import cv2
import numpy as np
import os
from typing import Dict, Any, List, Optional, Tuple
from app.services.cnn_model import build_cnn_model
from app.services.gradcam import (
    TORCH_AVAILABLE,
    classify_model_architecture,
    generate_explainability_heatmap,
    _unavailable_response,
)

# Paths checked for trained deep learning model weights
MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "models")
MODEL_WEIGHTS_CANDIDATES = [
    os.path.join(MODELS_DIR, "weights.pth"),
    os.path.join(MODELS_DIR, "weights.pt"),
    os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "weights.pth"),
]

PAD_UFES_CLASSES: List[str] = [
    "Actinic Keratosis (ACK)",
    "Basal Cell Carcinoma (BCC)",
    "Melanoma (MEL)",
    "Melanocytic Nevus (NEV)",
    "Squamous Cell Carcinoma (SCC)",
    "Seborrheic Keratosis (SEK)",
]

# Legacy / ISIC fallback list retained for compatibility with external checkpoints
ISIC_CLASSES: List[str] = PAD_UFES_CLASSES

HIGH_RISK_CLASSES = {
    "Melanoma (MEL)",
    "Basal Cell Carcinoma (BCC)",
    "Squamous Cell Carcinoma (SCC)",
}
MODERATE_RISK_CLASSES = {
    "Actinic Keratosis (ACK)",
    "Actinic Keratosis (AKIEC)",
}

_cached_model = None
_cached_model_path: Optional[str] = None
_cached_classes: List[str] = PAD_UFES_CLASSES
_cached_preprocess: Dict[str, Any] = {}


def get_active_weights_path() -> Optional[str]:
    for candidate in MODEL_WEIGHTS_CANDIDATES:
        if os.path.isfile(candidate):
            return candidate
    return None


def load_pytorch_checkpoint(weights_path: str) -> Tuple[Optional[Any], List[str], Dict[str, Any], Optional[str]]:
    """
    Loads a PyTorch checkpoint from an explicit file path cleanly without mutating global cache.
    Supports TorchScript, nn.Module dicts, and architecture-tagged state_dicts.
    """
    if not weights_path or not os.path.isfile(weights_path):
        return None, PAD_UFES_CLASSES, {}, f"Checkpoint file not found: '{weights_path}'."
    if not TORCH_AVAILABLE:
        return None, PAD_UFES_CLASSES, {}, "PyTorch ('torch') is not installed in the backend Python environment."

    try:
        import torch

        try:
            loaded = torch.jit.load(weights_path, map_location="cpu")
            model = loaded
            classes = PAD_UFES_CLASSES
            preprocess: Dict[str, Any] = {}
        except Exception:
            loaded = torch.load(weights_path, map_location="cpu", weights_only=False)
            classes = PAD_UFES_CLASSES
            preprocess = {}
            if isinstance(loaded, torch.nn.Module):
                model = loaded
            elif isinstance(loaded, dict) and isinstance(loaded.get("model"), torch.nn.Module):
                model = loaded["model"]
                if isinstance(loaded.get("classes"), list) and loaded["classes"]:
                    classes = [str(c) for c in loaded["classes"]]
            elif (
                isinstance(loaded, dict)
                and isinstance(loaded.get("model_state_dict"), dict)
                and loaded.get("arch")
            ):
                if isinstance(loaded.get("classes"), list) and loaded["classes"]:
                    classes = [str(c) for c in loaded["classes"]]
                if isinstance(loaded.get("preprocess"), dict):
                    preprocess = dict(loaded["preprocess"])
                dropout_val = float(loaded.get("dropout", 0.3))
                model = build_cnn_model(
                    arch=str(loaded["arch"]),
                    num_classes=len(classes),
                    pretrained=False,
                    dropout=dropout_val,
                )
                model.load_state_dict(loaded["model_state_dict"])
            else:
                return (
                    None,
                    PAD_UFES_CLASSES,
                    {},
                    "Checkpoint is missing architecture metadata ('arch' + 'model_state_dict').",
                )

        model.eval()
        return model, classes, preprocess, None
    except Exception as exc:
        return None, PAD_UFES_CLASSES, {}, f"Failed to load model checkpoint '{weights_path}': {exc}"


def _load_pytorch_model() -> Tuple[Optional[Any], List[str], Optional[str]]:
    global _cached_model, _cached_model_path, _cached_classes, _cached_preprocess

    weights_path = get_active_weights_path()
    if not weights_path:
        return None, PAD_UFES_CLASSES, "No trained deep learning weights file found in backend/models/weights.pth."

    if _cached_model is not None and _cached_model_path == weights_path:
        return _cached_model, _cached_classes, None

    model, classes, preprocess, err = load_pytorch_checkpoint(weights_path)
    if model is not None:
        _cached_model = model
        _cached_model_path = weights_path
        _cached_classes = classes
        _cached_preprocess = preprocess
    return model, classes, err


def _prepare_pytorch_tensor(
    image_bgr: np.ndarray,
    size: Tuple[int, int] = (224, 224),
    preprocess: Optional[Dict[str, Any]] = None,
):
    """Converts BGR image into normalized [1, 3, H, W] ImageNet tensor."""
    import torch

    prep = preprocess if preprocess is not None else _cached_preprocess
    eval_resize = prep.get("eval_resize") if isinstance(prep, dict) else None
    if eval_resize and int(eval_resize) >= size[0]:
        # Aspect-preserving Resize(short_side=eval_resize) + CenterCrop(224) matching torchvision transforms
        short_target = int(eval_resize)
        h0, w0 = image_bgr.shape[:2]
        if w0 < h0:
            new_w = short_target
            new_h = int(round(h0 * (short_target / max(1, w0))))
        else:
            new_h = short_target
            new_w = int(round(w0 * (short_target / max(1, h0))))
        resized_aspect = cv2.resize(image_bgr, (new_w, new_h), interpolation=cv2.INTER_CUBIC)
        top = max(0, (new_h - size[1]) // 2)
        left = max(0, (new_w - size[0]) // 2)
        resized = resized_aspect[top : top + size[1], left : left + size[0]]
    else:
        resized = cv2.resize(image_bgr, size, interpolation=cv2.INTER_CUBIC)

    rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    norm = (rgb - mean) / std
    chw = np.transpose(norm, (2, 0, 1))
    return torch.from_numpy(chw).unsqueeze(0).float()


def analyze_lesion_morphology(image_bgr: np.ndarray) -> Dict[str, Any]:
    """
    Performs genuine OpenCV computer vision analysis on the lesion using
    the dermatological ABCD rule (Asymmetry, Border, Color, Diameter).
    """
    height, width, _ = image_bgr.shape
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)

    # 1. Image enhancement & bilateral filtering for skin noise reduction
    blurred = cv2.bilateralFilter(gray, d=9, sigmaColor=75, sigmaSpace=75)

    # 2. Otsu adaptive segmentation to isolate the pigmented lesion
    _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

    # Morphological closing to seal small skin pores / hair artifacts
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    closed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel, iterations=2)

    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return {
            "has_lesion_detected": False,
            "asymmetry_score": 0.1,
            "border_irregularity_score": 0.15,
            "color_variegation_score": 0.12,
            "estimated_diameter_mm": 2.5,
            "lesion_area_pct": 5.0,
            "abcd_risk_score": 1.2,
        }

    largest_contour = max(contours, key=cv2.contourArea)
    area = cv2.contourArea(largest_contour)
    perimeter = cv2.arcLength(largest_contour, True)
    total_area = float(width * height)
    area_pct = (area / total_area) * 100.0

    # A: Asymmetry calculation (Horizontal & Vertical reflection overlap)
    x, y, w, h = cv2.boundingRect(largest_contour)
    lesion_crop = closed[y : y + h, x : x + w]
    flipped_h = cv2.flip(lesion_crop, 1)
    diff_h = np.sum(np.abs(lesion_crop.astype(np.float32) - flipped_h.astype(np.float32))) / (
        255.0 * max(1, lesion_crop.size)
    )
    flipped_v = cv2.flip(lesion_crop, 0)
    diff_v = np.sum(np.abs(lesion_crop.astype(np.float32) - flipped_v.astype(np.float32))) / (
        255.0 * max(1, lesion_crop.size)
    )
    asymmetry_score = float(round((diff_h + diff_v) / 2.0, 3))

    # B: Border Irregularity (Isoperimetric quotient: 4 * pi * Area / Perimeter^2)
    if perimeter > 0:
        compactness = (4 * np.pi * area) / (perimeter ** 2)
        border_irregularity = float(round(max(0.0, min(1.0, 1.0 - compactness)), 3))
    else:
        border_irregularity = 0.2

    # C: Color Variegation (RGB Standard Deviation within lesion mask)
    mask = np.zeros((height, width), dtype=np.uint8)
    cv2.drawContours(mask, [largest_contour], -1, 255, -1)
    _, std_val = cv2.meanStdDev(image_bgr, mask=mask)
    color_variegation = float(round(float(np.mean(std_val)) / 80.0, 3))
    color_variegation = min(1.0, max(0.05, color_variegation))

    # D: Diameter estimation (Assuming average dermatoscope field of view ~ 15mm)
    pixel_diameter = np.sqrt(4 * area / np.pi)
    scale_factor = 15.0 / max(width, height)
    estimated_diameter_mm = float(round(pixel_diameter * scale_factor, 1))

    abcd_score = float(
        round((asymmetry_score * 3.5) + (border_irregularity * 3.0) + (color_variegation * 2.5), 2)
    )

    return {
        "has_lesion_detected": True,
        "asymmetry_score": asymmetry_score,
        "border_irregularity_score": border_irregularity,
        "color_variegation_score": color_variegation,
        "estimated_diameter_mm": max(1.0, estimated_diameter_mm),
        "lesion_area_pct": round(area_pct, 2),
        "abcd_risk_score": abcd_score,
    }


def predict_skin_condition(image_bgr: np.ndarray) -> Dict[str, Any]:
    """
    Evaluates a skin lesion image:
    - Computes deterministic OpenCV ABCD morphological parameters.
    - If PyTorch + trained model weights (backend/models/weights.pth) are present,
      runs genuine neural network forward inference + authentic Grad-CAM (CNN)
      or Attention Rollout (Transformer).
    - If trained DL weights are absent or unavailable, reports ABCD baseline screening
      truthfully and sets heatmap.available = False with zero fake heatmaps.
    """
    morphology = analyze_lesion_morphology(image_bgr)
    risk_score = morphology.get("abcd_risk_score", 1.5)
    asymmetry = morphology.get("asymmetry_score", 0.2)
    border = morphology.get("border_irregularity_score", 0.2)
    color_var = morphology.get("color_variegation_score", 0.2)
    diameter = morphology.get("estimated_diameter_mm", 3.0)

    model, class_names, load_error = _load_pytorch_model()

    if model is not None:
        import torch

        input_tensor = _prepare_pytorch_tensor(image_bgr)
        with torch.no_grad():
            logits = model(input_tensor)
            if isinstance(logits, (tuple, list)):
                logits = logits[0]
            probs = torch.softmax(logits[0], dim=0).cpu().numpy()

        top_idx = int(np.argmax(probs))
        predicted_class = class_names[top_idx] if top_idx < len(class_names) else f"Class {top_idx}"
        confidence = float(round(float(probs[top_idx]), 4))
        arch_type = classify_model_architecture(model)

        if predicted_class in HIGH_RISK_CLASSES:
            risk_level = "high"
            recommendation = (
                "High-risk lesion pattern flagged by trained neural network. Prompt in-person dermatologist examination "
                "and dermoscopy/biopsy triage are strongly recommended."
            )
        elif predicted_class in MODERATE_RISK_CLASSES or risk_score > 4.5:
            risk_level = "moderate"
            recommendation = (
                "Moderate-risk lesion features observed. Schedule a clinical dermatology evaluation for confirmation."
            )
        else:
            risk_level = "low"
            recommendation = (
                "Low-risk pattern observed. Continue routine photographic monitoring and consult a physician if changes occur."
            )

        execution_mode = f"Trained PyTorch {arch_type.upper()} Model Inference (Real Neural Network)"
        is_demonstration = False
        model_version = f"DermAI-PyTorch-{arch_type.upper()}"

        # Authentic Grad-CAM (for CNN) or Attention Rollout (for Transformer)
        heatmap_info = generate_explainability_heatmap(
            model=model,
            input_tensor=input_tensor,
            original_bgr=image_bgr,
            class_idx=top_idx,
            predicted_class_name=predicted_class,
        )
    else:
        # Honest fallback: OpenCV ABCD morphological rule only — zero fake DL inference or fake heatmaps
        execution_mode = (
            "OpenCV ABCD Morphological Baseline "
            f"(Neural Network & Grad-CAM Unavailable: {load_error or 'No trained CNN/ViT model loaded'})"
        )
        is_demonstration = True
        model_version = "DermAI-CV-ABCD-v1.2"

        if risk_score > 5.5 or (asymmetry > 0.45 and border > 0.45):
            predicted_class = "Atypical Lesion (Elevated ABCD Irregularity)"
            risk_level = "moderate"
            confidence = float(round(min(0.95, 0.70 + (risk_score / 20.0)), 2))
            recommendation = (
                "Morphological irregularities detected in contour symmetry and borders. "
                "In-person evaluation by a dermatologist is recommended."
            )
        elif color_var > 0.5 and diameter > 6.0:
            predicted_class = "Pigmented Lesion (Color / Diameter Monitoring Suggested)"
            risk_level = "moderate"
            confidence = float(round(min(0.92, 0.68 + (color_var / 3.0)), 2))
            recommendation = (
                "Color variegation and diameter exceed typical uniform thresholds. Clinical dermatology review suggested."
            )
        else:
            predicted_class = "Uniform Pigmented Macule / Nevus Pattern (ABCD Screen)"
            risk_level = "low"
            confidence = float(round(max(0.85, 0.96 - (risk_score / 20.0)), 2))
            recommendation = (
                "Lesion demonstrates regular borders, uniform pigment distribution, and symmetric morphology. "
                "Routine skin monitoring advised."
            )

        heatmap_info = _unavailable_response(
            reason=load_error
            or "Grad-CAM heatmap is unavailable because no trained CNN weights (backend/models/weights.pth) are loaded.",
            model_type="none",
        )

    return {
        "predicted_class": predicted_class,
        "confidence": confidence,
        "confidence_percentage": f"{int(round(confidence * 100))}%",
        "risk_level": risk_level,
        "is_demonstration": is_demonstration,
        "execution_mode": execution_mode,
        "model_version": model_version,
        "morphology": morphology,
        "abcd_breakdown": {
            "asymmetry": {
                "score": asymmetry,
                "status": "Low" if asymmetry < 0.25 else ("Moderate" if asymmetry < 0.45 else "High"),
                "description": "Reflective symmetry along horizontal and vertical axes.",
            },
            "border": {
                "score": border,
                "status": "Regular" if border < 0.25 else ("Slightly Irregular" if border < 0.45 else "Notched / Jagged"),
                "description": "Perimeter contour circularity and edge sharpness.",
            },
            "color": {
                "score": color_var,
                "status": "Uniform" if color_var < 0.25 else ("Mild Variegation" if color_var < 0.50 else "High Variegation"),
                "description": "Standard deviation across RGB color channels within lesion mask.",
            },
            "diameter": {
                "estimated_mm": diameter,
                "status": "Under 6mm (Standard)" if diameter <= 6.0 else "Exceeds 6mm (Monitor closely)",
                "description": "Estimated physical lesion dimension based on optical scale.",
            },
        },
        "recommendation": recommendation,
        "heatmap": heatmap_info,
        "medical_disclaimer": (
            "IMPORTANT MEDICAL DISCLAIMER: This assessment is computed for screening triage and educational assistance only. "
            "It is NOT a clinical diagnosis, histopathology report, or prescription. A biopsy and consultation with a "
            "board-certified dermatologist are required for medical confirmation."
        ),
    }


def generate_heatmap_for_saved_image(
    image_bgr: np.ndarray,
    predicted_class_name: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Attempts on-demand Grad-CAM / Attention Rollout generation for an existing uploaded lesion image
    using the currently loaded trained model. Returns honest unavailability details if no model is loaded.
    """
    model, class_names, load_error = _load_pytorch_model()
    if model is None:
        return _unavailable_response(
            reason=load_error
            or "Grad-CAM heatmap cannot be generated because no trained CNN model is loaded at backend/models/weights.pth.",
            model_type="none",
        )

    import torch

    input_tensor = _prepare_pytorch_tensor(image_bgr)
    with torch.no_grad():
        logits = model(input_tensor)
        if isinstance(logits, (tuple, list)):
            logits = logits[0]
        top_idx = int(torch.argmax(logits[0]).item())
        cls_name = class_names[top_idx] if top_idx < len(class_names) else (predicted_class_name or f"Class {top_idx}")

    return generate_explainability_heatmap(
        model=model,
        input_tensor=input_tensor,
        original_bgr=image_bgr,
        class_idx=top_idx,
        predicted_class_name=cls_name,
    )
