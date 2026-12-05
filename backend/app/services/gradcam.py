import base64
import importlib.util
from typing import Any, Dict, List, Optional, Tuple
import cv2
import numpy as np

# Check PyTorch availability without crashing if DL packages are absent
TORCH_AVAILABLE = importlib.util.find_spec("torch") is not None


def _encode_bgr_to_base64(image_bgr: np.ndarray, ext: str = ".png") -> str:
    """Encodes an OpenCV BGR image to a data-URI base64 string."""
    ok, buffer = cv2.imencode(ext, image_bgr)
    if not ok:
        raise ValueError("Failed to encode visualization image.")
    mime = "image/png" if ext.lower() == ".png" else "image/jpeg"
    return f"data:{mime};base64," + base64.b64encode(buffer).decode("utf-8")


def _unavailable_response(reason: str, model_type: str = "none") -> Dict[str, Any]:
    """Returns a truthful unavailable Grad-CAM payload with zero fake images."""
    return {
        "available": False,
        "status": "unavailable",
        "model_type": model_type,
        "method": None,
        "target_layer": None,
        "target_class_index": None,
        "target_class_name": None,
        "reason": reason,
        "original_base64": None,
        "heatmap_base64": None,
        "overlay_base64": None,
    }


def classify_model_architecture(model: Any) -> str:
    """
    Inspects a PyTorch module to determine whether it is a CNN, Vision Transformer (ViT),
    or an unrecognized architecture. Never treats a Transformer blindly as a CNN.
    """
    if not TORCH_AVAILABLE or model is None:
        return "none"

    import torch.nn as nn

    conv_layers = []
    attn_layers = []
    module_names: List[str] = []

    for name, module in model.named_modules():
        module_names.append(name.lower())
        cls_name = module.__class__.__name__.lower()
        if isinstance(module, nn.Conv2d):
            conv_layers.append((name, module))
        if (
            isinstance(module, nn.MultiheadAttention)
            or "attention" in cls_name
            or "selfattention" in cls_name
            or "windowattention" in cls_name
            or "block" in name.lower() and "attn" in name.lower()
        ):
            attn_layers.append((name, module))

    # Vision Transformer / Swin / DeiT typically have patch_embed or encoder.layers + MultiheadAttention
    # and only 1 Conv2d (the initial patch projection conv_proj / patch_embed.proj)
    has_vit_markers = any(
        k in n for n in module_names for k in ("patch_embed", "conv_proj", "encoder.layers", "pos_embed", "cls_token")
    )
    if attn_layers and (has_vit_markers or len(conv_layers) <= 2):
        return "transformer"

    if len(conv_layers) > 0:
        return "cnn"

    return "unknown"


def find_target_conv_layer(model: Any) -> Tuple[Optional[str], Optional[Any]]:
    """
    Identifies the appropriate final spatial convolutional layer for Grad-CAM
    across common CNN architectures (ResNet, EfficientNet, DenseNet, MobileNet, ConvNeXt, custom CNNs).
    """
    if not TORCH_AVAILABLE or model is None:
        return None, None

    import torch.nn as nn

    # 1. Check canonical backbone target locations first
    if hasattr(model, "layer4") and isinstance(model.layer4, nn.Sequential) and len(model.layer4) > 0:
        last_block = model.layer4[-1]
        last_conv = None
        last_conv_name = None
        for sub_name, sub_mod in last_block.named_modules():
            if isinstance(sub_mod, nn.Conv2d):
                last_conv = sub_mod
                last_conv_name = f"layer4.{len(model.layer4) - 1}.{sub_name}".rstrip(".")
        if last_conv is not None:
            return last_conv_name, last_conv

    if hasattr(model, "features"):
        last_conv = None
        last_conv_name = None
        for sub_name, sub_mod in model.features.named_modules():
            if isinstance(sub_mod, nn.Conv2d):
                last_conv = sub_mod
                last_conv_name = f"features.{sub_name}".rstrip(".")
        if last_conv is not None:
            return last_conv_name, last_conv

    # 2. General fallback: final nn.Conv2d layer in forward topology
    all_convs = [(name, mod) for name, mod in model.named_modules() if isinstance(mod, nn.Conv2d)]
    if not all_convs:
        return None, None
    return all_convs[-1]


class CNNGradCAM:
    """
    Authentic Gradient-weighted Class Activation Mapping (Selvaraju et al., ICCV 2017)
    attached to a verified CNN nn.Conv2d target layer via forward/backward hooks.
    """

    def __init__(self, model: Any, target_layer: Any, target_layer_name: str):
        self.model = model
        self.target_layer = target_layer
        self.target_layer_name = target_layer_name
        self.activations = None
        self.gradients = None
        self._handles = []

    def _register_hooks(self) -> None:
        def forward_hook(_module, _inp, output):
            self.activations = output.detach()

        def backward_hook(_module, _grad_input, grad_output):
            if grad_output and grad_output[0] is not None:
                self.gradients = grad_output[0].detach()

        self._handles.append(self.target_layer.register_forward_hook(forward_hook))
        self._handles.append(self.target_layer.register_full_backward_hook(backward_hook))

    def _remove_hooks(self) -> None:
        for h in self._handles:
            try:
                h.remove()
            except Exception:
                pass
        self._handles.clear()

    def compute_cam(self, input_tensor: Any, class_idx: Optional[int] = None) -> Tuple[np.ndarray, int]:
        import torch

        self.activations = None
        self.gradients = None
        self._register_hooks()

        try:
            self.model.eval()
            self.model.zero_grad(set_to_none=True)

            tensor_req = input_tensor.clone().detach().requires_grad_(True)
            logits = self.model(tensor_req)
            if isinstance(logits, (tuple, list)):
                logits = logits[0]

            if logits.ndim != 2 or logits.shape[0] < 1:
                raise ValueError(f"Unexpected model output tensor shape for Grad-CAM: {tuple(logits.shape)}")

            target_idx = int(torch.argmax(logits[0]).item()) if class_idx is None else int(class_idx)
            target_score = logits[0, target_idx]
            target_score.backward()

            if self.activations is None or self.gradients is None:
                raise RuntimeError(
                    f"Grad-CAM hooks on layer '{self.target_layer_name}' did not receive activations/gradients."
                )

            if self.activations.ndim != 4 or self.activations.shape[2] < 2 or self.activations.shape[3] < 2:
                raise RuntimeError(
                    f"Target layer '{self.target_layer_name}' output shape {tuple(self.activations.shape)} "
                    "is not a spatial 2D feature map suitable for Grad-CAM."
                )

            # Global average pooling of gradients -> channel weights alpha_k
            weights = torch.mean(self.gradients, dim=(2, 3), keepdim=True)
            cam = torch.sum(weights * self.activations, dim=1).squeeze(0)
            cam = torch.relu(cam).cpu().numpy().astype(np.float32)

            cam_min, cam_max = float(cam.min()), float(cam.max())
            if cam_max - cam_min < 1e-8:
                raise RuntimeError(
                    "Grad-CAM activation gradient magnitude was near zero for the predicted class; refusing to fabricate a map."
                )

            cam_norm = (cam - cam_min) / (cam_max - cam_min)
            return cam_norm, target_idx
        finally:
            self._remove_hooks()


def generate_vit_attention_map(
    model: Any,
    input_tensor: Any,
    original_bgr: np.ndarray,
    predicted_class_name: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Dedicated Vision Transformer attention rollout visualizer.
    Only activates if the model exposes real spatial self-attention weights; never runs CNN Grad-CAM blindly.
    """
    import torch

    attention_maps: List[Any] = []
    handles = []

    def _collect_attn_hook(module, _inp, output):
        # Supports torchvision / custom blocks returning (out, attn_weights) or storing last_attn
        if hasattr(module, "last_attn") and module.last_attn is not None:
            attention_maps.append(module.last_attn.detach())
        elif isinstance(output, (tuple, list)) and len(output) >= 2 and output[1] is not None:
            attention_maps.append(output[1].detach())

    for _name, mod in model.named_modules():
        cls_name = mod.__class__.__name__.lower()
        if "attention" in cls_name or "multiheadattention" in cls_name:
            handles.append(mod.register_forward_hook(_collect_attn_hook))

    try:
        with torch.no_grad():
            _ = model(input_tensor)
    finally:
        for h in handles:
            try:
                h.remove()
            except Exception:
                pass

    if not attention_maps:
        return _unavailable_response(
            "Vision Transformer model detected, but its layers do not expose spatial self-attention weight tensors. "
            "CNN Grad-CAM was intentionally blocked because convolutional Grad-CAM cannot be validly applied to pure Transformer patches.",
            model_type="transformer",
        )

    try:
        # Standard Attention Rollout across collected attention layers [B, Heads, N, N] or [B, N, N]
        rollout = None
        for attn in attention_maps:
            if attn.ndim == 4:
                attn_heads_mean = attn[0].mean(dim=0)  # [N, N]
            elif attn.ndim == 3:
                attn_heads_mean = attn[0]
            else:
                continue
            tokens = attn_heads_mean.shape[0]
            eye = torch.eye(tokens, device=attn_heads_mean.device)
            aug = 0.5 * attn_heads_mean + 0.5 * eye
            aug = aug / (aug.sum(dim=-1, keepdim=True) + 1e-8)
            rollout = aug if rollout is None else torch.matmul(aug, rollout)

        if rollout is None:
            raise RuntimeError("No valid attention matrices captured for rollout.")

        # Assume token 0 is CLS token attending to grid patches [1:]
        cls_attn = rollout[0, 1:].cpu().numpy().astype(np.float32)
        side = int(np.sqrt(cls_attn.shape[0]))
        if side * side != cls_attn.shape[0] or side < 2:
            raise RuntimeError(f"Patch token count ({cls_attn.shape[0]}) is not a square spatial grid.")

        attn_grid = cls_attn.reshape(side, side)
        a_min, a_max = float(attn_grid.min()), float(attn_grid.max())
        if a_max - a_min < 1e-8:
            raise RuntimeError("Attention rollout map was uniform; refusing to display.")
        attn_norm = (attn_grid - a_min) / (a_max - a_min)

        h, w = original_bgr.shape[:2]
        cam_resized = cv2.resize(attn_norm, (w, h), interpolation=cv2.INTER_CUBIC)
        cam_uint8 = np.uint8(np.clip(cam_resized * 255.0, 0, 255))
        heatmap_bgr = cv2.applyColorMap(cam_uint8, cv2.COLORMAP_JET)
        overlay_bgr = cv2.addWeighted(original_bgr, 0.58, heatmap_bgr, 0.42, 0)

        return {
            "available": True,
            "status": "generated",
            "model_type": "transformer",
            "method": "Vision Transformer Attention Rollout",
            "target_layer": f"{len(attention_maps)} self-attention blocks",
            "target_class_index": None,
            "target_class_name": predicted_class_name,
            "reason": "Attention rollout computed from verified Transformer self-attention weights.",
            "original_base64": _encode_bgr_to_base64(original_bgr, ".jpg"),
            "heatmap_base64": _encode_bgr_to_base64(heatmap_bgr, ".png"),
            "overlay_base64": _encode_bgr_to_base64(overlay_bgr, ".png"),
        }
    except Exception as exc:
        return _unavailable_response(
            f"Vision Transformer attention visualization could not be generated: {exc}",
            model_type="transformer",
        )


def generate_explainability_heatmap(
    model: Optional[Any],
    input_tensor: Optional[Any],
    original_bgr: np.ndarray,
    class_idx: Optional[int] = None,
    predicted_class_name: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Generates an authentic Grad-CAM (for CNNs) or Attention Rollout (for ViTs) heatmap
    strictly bound to the loaded trained model and input image.
    Never generates random/synthetic/Otsu placeholders disguised as Grad-CAM.
    """
    if not TORCH_AVAILABLE:
        return _unavailable_response(
            "Grad-CAM heatmap is unavailable because PyTorch is not installed in the backend runtime, "
            "and no trained CNN weights (backend/models/weights.pth) are loaded. "
            "The system is running deterministic OpenCV ABCD morphological screening only.",
            model_type="none",
        )

    if model is None or input_tensor is None:
        return _unavailable_response(
            "Grad-CAM heatmap is unavailable because no trained CNN model file (backend/models/weights.pth) is present. "
            "Grad-CAM requires convolutional feature-map activations and class gradients from a trained neural network.",
            model_type="none",
        )

    arch_type = classify_model_architecture(model)

    if arch_type == "transformer":
        return generate_vit_attention_map(model, input_tensor, original_bgr, predicted_class_name)

    if arch_type != "cnn":
        return _unavailable_response(
            f"Model architecture '{arch_type}' does not contain spatial convolutional layers required for Grad-CAM.",
            model_type=arch_type,
        )

    target_name, target_layer = find_target_conv_layer(model)
    if target_layer is None or not target_name:
        return _unavailable_response(
            "Could not identify a suitable target convolutional layer (nn.Conv2d) in the loaded CNN model.",
            model_type="cnn",
        )

    try:
        extractor = CNNGradCAM(model, target_layer, target_name)
        cam_norm, used_class_idx = extractor.compute_cam(input_tensor, class_idx=class_idx)

        h, w = original_bgr.shape[:2]
        cam_resized = cv2.resize(cam_norm, (w, h), interpolation=cv2.INTER_CUBIC)
        cam_uint8 = np.uint8(np.clip(cam_resized * 255.0, 0, 255))
        heatmap_bgr = cv2.applyColorMap(cam_uint8, cv2.COLORMAP_JET)
        overlay_bgr = cv2.addWeighted(original_bgr, 0.58, heatmap_bgr, 0.42, 0)

        return {
            "available": True,
            "status": "generated",
            "model_type": "cnn",
            "method": "Grad-CAM (Gradient-weighted Class Activation Mapping)",
            "target_layer": target_name,
            "target_class_index": used_class_idx,
            "target_class_name": predicted_class_name,
            "reason": f"Grad-CAM computed from convolutional layer '{target_name}' for class index {used_class_idx}.",
            "original_base64": _encode_bgr_to_base64(original_bgr, ".jpg"),
            "heatmap_base64": _encode_bgr_to_base64(heatmap_bgr, ".png"),
            "overlay_base64": _encode_bgr_to_base64(overlay_bgr, ".png"),
        }
    except Exception as exc:
        return _unavailable_response(
            f"Grad-CAM generation failed for target layer '{target_name}': {exc}",
            model_type="cnn",
        )
