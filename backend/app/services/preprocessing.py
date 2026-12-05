import cv2
import base64
import numpy as np
from app.models.schemas import PreprocessingDetails

DEFAULT_TARGET_SIZE = (224, 224)

def preprocess_image(image_bgr: np.ndarray, target_size=DEFAULT_TARGET_SIZE):
    """
    Standard preprocessing pipeline for skin lesion imaging:
    1. Resize image to model-ready dimensions (e.g. 224x224).
    2. Convert color space from BGR to RGB.
    3. Normalize pixel intensities to [0, 1].
    4. Produce a base64 preview representation.
    """
    # Resize with inter-cubic interpolation for smooth skin texture retention
    resized_bgr = cv2.resize(image_bgr, target_size, interpolation=cv2.INTER_CUBIC)

    # Convert BGR to RGB
    rgb_image = cv2.cvtColor(resized_bgr, cv2.COLOR_BGR2RGB)

    # Normalize pixel values to 0.0 - 1.0 float32
    normalized_array = rgb_image.astype(np.float32) / 255.0

    # Encode resized preview image to JPEG base64 for frontend display
    _, buffer = cv2.imencode('.jpg', resized_bgr)
    preview_base64 = "data:image/jpeg;base64," + base64.b64encode(buffer).decode('utf-8')

    details = PreprocessingDetails(
        target_size=list(target_size),
        color_space="RGB",
        normalized=True
    )

    return normalized_array, preview_base64, details

