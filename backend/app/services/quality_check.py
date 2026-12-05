import cv2
import numpy as np
from app.models.schemas import QualityMetrics

# Thresholds for skin image quality assessment
BLUR_THRESHOLD = 100.0       # Laplacian variance below this is considered blurry
BRIGHTNESS_MIN = 60.0        # Mean intensity below this is too dark
BRIGHTNESS_MAX = 205.0       # Mean intensity above this is overexposed
CONTRAST_MIN = 35.0          # Standard deviation below this indicates poor contrast

def assess_image_quality(image_bgr: np.ndarray) -> QualityMetrics:
    """
    Analyzes an OpenCV BGR image for blurriness, brightness, and contrast.
    Provides medical skin imaging recommendations if quality is suboptimal.
    """
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)

    # 1. Blur evaluation using Laplacian variance
    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    is_blurry = laplacian_var < BLUR_THRESHOLD

    if laplacian_var < 50.0:
        clarity_status = "poor"
    elif laplacian_var < BLUR_THRESHOLD:
        clarity_status = "acceptable"
    else:
        clarity_status = "sharp"

    # 2. Brightness evaluation using average pixel luminance
    brightness_score = float(np.mean(gray))
    if brightness_score < BRIGHTNESS_MIN:
        brightness_status = "too_dark"
    elif brightness_score > BRIGHTNESS_MAX:
        brightness_status = "overexposed"
    else:
        brightness_status = "optimal"

    # 3. Contrast evaluation using standard deviation
    contrast_score = float(np.std(gray))

    # 4. Formulate recommendations
    recommendations = []
    if is_blurry:
        recommendations.append("The image appears blurry. Please hold camera steady or tap to focus.")
    if brightness_status == "too_dark":
        recommendations.append("The lighting is too dim. Please ensure well-lit direct lighting on the skin.")
    elif brightness_status == "overexposed":
        recommendations.append("The image is washed out. Avoid harsh glare or flash directly on shiny skin.")
    if contrast_score < CONTRAST_MIN:
        recommendations.append("Low color contrast detected. Ensure clear visual separation between lesion and surrounding skin.")

    # Determine overall quality
    if is_blurry and (brightness_status != "optimal"):
        overall_quality = "fail"
    elif is_blurry or (brightness_status != "optimal") or (contrast_score < CONTRAST_MIN):
        overall_quality = "warning"
    else:
        overall_quality = "pass"
        recommendations.append("Image quality is optimal for deep learning analysis.")

    return QualityMetrics(
        blur_score=round(laplacian_var, 2),
        is_blurry=is_blurry,
        brightness_score=round(brightness_score, 2),
        brightness_status=brightness_status,
        contrast_score=round(contrast_score, 2),
        clarity_status=clarity_status,
        overall_quality=overall_quality,
        recommendations=recommendations
    )

