# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 10: Dataset and AI Model Report

---

### 1. Training Dataset: PAD-UFES-20 Clinical Skin Lesion Taxonomy

DermAI's active deep learning classifier is trained on the **PAD-UFES-20** clinical smartphone skin lesion dataset (`2,298` PNG images across `1,373` unique patients), partitioned cleanly at the **patient level** (`0` patient overlap across splits in `backend/dataset/pad_ufes_20_splits/`):

1. `ACK`: Actinic Keratosis (`1,605` total train / `347` val / `346` held-out test across all 6 classes)
2. `BCC`: Basal Cell Carcinoma
3. `NEV`: Melanocytic Nevus
4. `MEL`: Melanoma
5. `SEK`: Seborrheic Keratosis
6. `SCC`: Squamous Cell Carcinoma

---

### 2. Active Inference & Explainability Architecture in This Codebase

DermAI runs a **dual-mode inference & explainability architecture** with **ResNet18** active as the primary production research model:

#### 2.1 Mode A — Active Trained PyTorch CNN + Grad-CAM (`backend/models/weights.pth`)
- Executed automatically in `backend/app/services/ai_engine.py` whenever PyTorch and `backend/models/weights.pth` are present (currently verified active with `torch` + `torchvision` in `backend/venv`).
- **Active Selected Model:** **ResNet18** (`build_cnn_model('resnet18', num_classes=6)` in `backend/app/services/cnn_model.py`), Epoch 11 checkpoint selected by validation Macro F1.
- **Preprocessing Pipeline:** Deterministic BGR-to-RGB conversion, resize to $224 \times 224$, and ImageNet normalization (`mean=[0.485, 0.456, 0.406]`, `std=[0.229, 0.224, 0.225]`).
- **Grad-CAM Explainability (`gradcam.py`):** `CNNGradCAM` targets **`layer4.1.conv2`**, computes gradients and activations for the predicted class index, applies ReLU + min-max normalization, overlays OpenCV `COLORMAP_JET` (`0.60 * original + 0.40 * heatmap`), and persists `heatmap.png` and `overlay.png` per scan (`available: True`). Architecture guard (`classify_model_architecture`) strictly prevents blind CNN Grad-CAM execution on Vision Transformers.
- **Model Selection Summary (Dataset-Based Evaluation):**
  - **Active Model — ResNet18 (`backend/models/weights.pth`):** Held-out Test Accuracy **66.47%**, Test Macro F1 **58.43%** (`Weighted F1: 66.53%`).
  - **Archived Candidate — EfficientNet-B0-Reg (`backend/models/experiments/efficientnet_b0_reg/`):** Held-out Test Accuracy **65.32%**, Test Macro F1 **55.66%** (retained in experiments folder, **not promoted**).
  - **Selection Rationale:** Better overall held-out test performance with ResNet18 (`+1.15 pp` accuracy, `+2.77 pp` Macro F1).

#### 2.2 Mode B — Deterministic OpenCV ABCD Morphological Corroboration & Fallback
- Computed alongside every CNN prediction (and automatically serves as transparent fallback `is_demonstration: True` if trained weights are unavailable):
  1. **Quality Verification (`quality_check.py`)**: Laplacian variance sharpness score, grayscale brightness range (`too_dark` / `optimal` / `overexposed`), and dynamic contrast standard deviation.
  2. **Otsu Segmentation (`ai_engine.py`)**: Grayscale Gaussian smoothing followed by inverse Otsu thresholding to isolate the primary lesion contour.
  3. **ABCD Feature Quantification**:
     - **Asymmetry ($A$)**: Axial flip IoU discrepancy across the bounding-box crop.
     - **Border Irregularity ($B$)**: Isoperimetric compactness $1 - \frac{4\pi \cdot \text{Area}}{\text{Perimeter}^2}$.
     - **Color Variance ($C$)**: Cross-channel standard deviation in RGB/HSV within the lesion mask.
     - **Diameter ($D$)**: Equivalent circular pixel diameter heuristic scaled for screening display.
  4. **Honest Explainability Guard (`gradcam.py`)**: When operating without trained weights, strictly returns `available: false` (`heatmap.status = "unavailable"`); **no synthetic or fake heatmap is ever generated.**

---

### 3. Research Prototype & Clinical Disclaimer

> [!IMPORTANT]
> **DermAI is a research and educational decision-support prototype and has NOT completed independent clinical validation.** Held-out test metrics (`66.47%` accuracy, `58.43%` Macro F1) are dataset-based evaluations on PAD-UFES-20 (where `MEL` has $n=8$ and `SCC` has $n=29$ test images). Model outputs must never be used for autonomous medical diagnosis or replace evaluation and biopsy by a board-certified dermatologist.
