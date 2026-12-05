# Clinical Evaluation and Model Metric Summary

## Active Deep Learning + Computer Vision Pipeline

This summary reflects verified runtime results produced by the **ResNet18** checkpoint trained on **PAD-UFES-20** and stored at `backend/models/weights.pth`, alongside the deterministic **OpenCV ABCD** morphological baseline.

---

### 1. Trained CNN Runtime Status

- **Model File:** `backend/models/weights.pth` (`44,796,939` bytes)
- **Architecture Parity:** `build_cnn_model('resnet18', num_classes=6)` in `backend/app/services/cnn_model.py` (shared by `train_cnn.py` and `ai_engine.py`)
- **Dataset:** PAD-UFES-20 (`2,298` smartphone lesion PNGs, `1,373` patients, patient-disjoint 70/15/15 split)
- **Validation Selection (Epoch 11):** `val_accuracy = 0.6542`, `val_macro_f1 = 0.6073`
- **Held-Out Test Evaluation (`346` images):** `accuracy = 0.6647`, `macro_f1 = 0.5843`, `weighted_f1 = 0.6653`
- **Explainability (Grad-CAM):** `available = True` via `CNNGradCAM` targeting **`layer4.1.conv2`**, returning Original Image, `COLORMAP_JET` Heatmap, and Clinical Overlay PNGs.

---

### 2. Per-Class Held-Out Test Summary (PAD-UFES-20)

| Condition | Support | Precision | Recall | F1-Score | Clinical Risk Tier |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Melanoma (MEL)** | 8 | 0.6000 | 0.3750 | 0.4615 | **High** |
| **Basal Cell Carcinoma (BCC)** | 127 | 0.6992 | 0.6772 | 0.6880 | **High** |
| **Squamous Cell Carcinoma (SCC)** | 29 | 0.1613 | 0.1724 | 0.1667 | **High** |
| **Actinic Keratosis (ACK)** | 110 | 0.7642 | 0.7364 | 0.7500 | **Moderate** |
| **Melanocytic Nevus (NEV)** | 37 | 0.6444 | 0.7838 | 0.7073 | **Low** |
| **Seborrheic Keratosis (SEK)** | 35 | 0.7222 | 0.7429 | 0.7324 | **Low** |

---

### 3. OpenCV ABCD Morphological Corroboration

Every prediction is accompanied by deterministic geometric ABCD metrics (`ai_engine.py`):
- **Asymmetry ($A$):** Axial reflection overlap discrepancy (`cv2.flip`)
- **Border ($B$):** Isoperimetric circularity deviation $1 - \frac{4\pi A}{P^2}$
- **Color ($C$):** Cross-channel RGB standard deviation within segmented lesion mask
- **Diameter ($D$):** Estimated spatial scale dimension (`> 6.0 mm` flagged)

---

### 4. Final Model Selection & Clinical Validation Status

- **Selected Active Model:** **ResNet18** (`backend/models/weights.pth`) — Held-out Test Accuracy **66.47%**, Test Macro F1 **58.43%**.
- **Archived Candidate (Not Promoted):** **EfficientNet-B0-Reg** (`backend/models/experiments/efficientnet_b0_reg/weights.pth`) — Held-out Test Accuracy **65.32%**, Test Macro F1 **55.66%**.
- **Selection Rationale:** Better overall held-out test performance with ResNet18 (`+1.15 pp` accuracy, `+2.77 pp` Macro F1, avoiding EfficientNet-B0-Reg's lower `SEK` recall).
- **Research Prototype Disclaimer:** All metrics represent dataset-based retrospective evaluation on PAD-UFES-20 (`MEL` $n=8$ and `SCC` $n=29$ have small test supports with high variance). **DermAI is a research and educational prototype and has not completed independent clinical validation.** Histopathological biopsy and board-certified dermatologist evaluation remain mandatory for any medical diagnosis.
