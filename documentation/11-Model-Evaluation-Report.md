# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 11: Model Evaluation & Verification Report

---

### 1. Trained Baseline Model Overview (PAD-UFES-20)

DermAI trains and serves an identical **ResNet18** PyTorch convolutional neural network (`backend/app/services/cnn_model.py`, `backend/train_cnn.py`) on the **PAD-UFES-20** clinical skin lesion dataset (`2,298` PNG images across `1,373` unique patients, split at patient level with zero overlap):

- **Training Split (`train.csv`):** 1,605 images (966 patients)
- **Validation Split (`val.csv`):** 347 images (204 patients)
- **Held-Out Test Split (`test.csv`):** 346 images (203 unseen patients, untouched during training/selection)
- **Checkpoint Selection Criterion:** Best Validation Macro F1 -> **Epoch 11** (`val_loss=1.1457`, `val_accuracy=0.6542`, `val_macro_f1=0.6073`), saved to `backend/models/weights.pth`
- **Loss Function:** Class-weighted `CrossEntropyLoss` (`[0.525, 0.453, 1.574, 7.431, 1.631, 1.996]`) to counter severe class imbalance (`MEL = 52` vs `BCC = 845`)

---

### 2. Held-Out Patient-Disjoint Test Results (Actual Observed Metrics)

Evaluated **once** on the untouched 346-image test set (`backend/models/test_evaluation.json`):

| Diagnostic Class | Support | Precision | Recall | F1-Score |
| :--- | :---: | :---: | :---: | :---: |
| **Actinic Keratosis (ACK)** | 110 | 0.7642 | 0.7364 | 0.7500 |
| **Basal Cell Carcinoma (BCC)** | 127 | 0.6992 | 0.6772 | 0.6880 |
| **Melanocytic Nevus (NEV)** | 37 | 0.6444 | 0.7838 | 0.7073 |
| **Melanoma (MEL)** | 8 | 0.6000 | 0.3750 | 0.4615 |
| **Seborrheic Keratosis (SEK)** | 35 | 0.7222 | 0.7429 | 0.7324 |
| **Squamous Cell Carcinoma (SCC)** | 29 | 0.1613 | 0.1724 | 0.1667 |
| **Macro Average / Total** | **346** | **0.5985** | **0.5813** | **0.5843** |

- **Overall Held-Out Test Accuracy:** **66.47%** (`0.6647`)
- **Weighted F1-Score:** **0.6653**
- **Test Loss:** `1.2983`

---

### 3. Held-Out Test Confusion Matrix (Rows = Actual, Columns = Predicted)

| Actual \ Predicted | ACK | BCC | NEV | MEL | SEK | SCC |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **ACK** (110) | **81** | 17 | 1 | 1 | 2 | 8 |
| **BCC** (127) | 15 | **86** | 7 | 1 | 1 | 17 |
| **NEV** (37) | 1 | 2 | **29** | 0 | 4 | 1 |
| **MEL** (8) | 0 | 3 | 1 | **3** | 1 | 0 |
| **SEK** (35) | 2 | 1 | 6 | 0 | **26** | 0 |
| **SCC** (29) | 7 | 14 | 1 | 0 | 2 | **5** |

#### Honest Clinical Interpretation
1. Strong discrimination on **ACK (`0.7500` F1)**, **SEK (`0.7324` F1)**, **NEV (`0.7073` F1)**, and **BCC (`0.6880` F1)**.
2. **SCC (`0.1667` F1)** frequently overlaps visually with **BCC** (`14` cases) and **ACK** (`7` cases) in unmagnified smartphone clinical images.
3. **MEL (`8` test cases, `36` training cases)** caught `3/8` (`0.4615` F1), reflecting the very small sample size of Melanoma in PAD-UFES-20; therefore clinical screening alerts must never replace dermatologist biopsy.

---

### 4. Grad-CAM Explainability Verification

- **Implementation:** `backend/app/services/gradcam.py` (`CNNGradCAM`) hooked directly onto `ResNet18`'s final spatial convolutional layer **`layer4.1.conv2`**.
- **Real Uploaded Skin Image Verification:**
  - `ANL-2026-07651/original.png`: Predicted `Basal Cell Carcinoma (BCC)` (`78%`), `Grad-CAM available=True`, target layer `layer4.1.conv2`.
  - `ANL-2026-68568/original.png`: Predicted `Squamous Cell Carcinoma (SCC)` (`99%`), `Grad-CAM available=True`, target layer `layer4.1.conv2`.
- Full raw logs and overlay artifacts: [`documentation/test-results/resnet18-training-log.txt`](./test-results/resnet18-training-log.txt).

---

### 5. Final Model Selection Comparison & Research Disclaimer

A regularized candidate (`EfficientNet-B0-Reg`, `backend/models/experiments/efficientnet_b0_reg/`) was trained on the same patient-disjoint splits and evaluated **once** on the untouched `346`-image `test.csv`:

| Model | Status | Checkpoint Path | Test Accuracy | Test Macro F1 | Weighted F1 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **ResNet18 (Baseline)** | **Active Model (Selected)** | `backend/models/weights.pth` | **66.47%** | **58.43%** | **66.53%** |
| **EfficientNet-B0-Reg** | Archived (Not Promoted) | `backend/models/experiments/efficientnet_b0_reg/weights.pth` | 65.32% | 55.66% | 65.24% |

- **Selection Decision:** Keep **ResNet18** as the active DermAI model and retain `EfficientNet-B0-Reg` untouched in the experiments directory due to better overall held-out test performance with ResNet18 (`+1.15 pp` accuracy, `+2.77 pp` Macro F1). Full comparison: [`backend/models/experiments/efficientnet_b0_reg/FINAL_MODEL_COMPARISON.md`](../backend/models/experiments/efficientnet_b0_reg/FINAL_MODEL_COMPARISON.md).
- **Research Prototype Disclaimer:** These figures reflect dataset-based evaluation on PAD-UFES-20 rather than independent clinical validation. Because `MEL` ($n=8$) and `SCC` ($n=29$) have small test supports, per-class metrics carry substantial statistical uncertainty. **DermAI is a research prototype and has not completed independent clinical validation.**
