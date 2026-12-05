# DermAI — Model Improvement Comparison Report (Phase 1A & Phase 1B)

**Evaluation Split:** Strictly `backend/dataset/pad_ufes_20_splits/val.csv` (**347 images**, **204 unique patients**, 0 patient overlap with train).
**Held-Out Test Isolation:** `test.csv` (`346` images) was **NOT** touched or evaluated during either experiment.
**Baseline Preservation:** Original [weights.pth](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/models/weights.pth), [training_history.json](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/models/training_history.json), and [test_evaluation.json](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/models/test_evaluation.json) remain completely unmodified.

---

## 1. Training Configuration Comparison

| Setting | Baseline (`weights.pth`) | Phase 1A (`resnet18_reg`) | Phase 1B (`efficientnet_b0_reg`) |
| :--- | :--- | :--- | :--- |
| **Architecture** | `resnet18` (`dropout=0.3`) | `resnet18` (`dropout=0.4`) | **`efficientnet_b0` (`dropout=0.4`)** |
| **Checkpoint Folder** | `backend/models/` | `backend/models/experiments/resnet18_reg/` | `backend/models/experiments/efficientnet_b0_reg/` |
| **Augmentation** | H/V Flip, `cv2.resize(224,224)` | `RandomResizedCrop(224)`, H/V Flip, Rotation `±25°`, `ColorJitter`, `RandomErasing(0.2)`; Eval `Resize(256)+CenterCrop(224)` | Same clinical augmentation & eval resize/crop |
| **Class Weights** | Linear inverse (`16.4×` ratio) | Sqrt-smoothed (`4.05×` ratio: `[0.539, 0.5, 0.933, 2.027, 0.95, 1.051]`) | Sqrt-smoothed (`4.05×` ratio) |
| **Label Smoothing** | `0.0` | `0.05` | `0.05` |
| **Optimizer & LR** | AdamW `lr=1e-4`, `wd=1e-4` | AdamW differential (`backbone=5e-5`, `head=3e-4`, `wd=1e-2`) + CosineAnnealingLR | AdamW differential (`backbone=5e-5`, `head=3e-4`, `wd=1e-2`) + CosineAnnealingLR |
| **Epochs Ran / Best Epoch** | `12` / Best **Ep 11** | `15` (no early stop triggered) / Best **Ep 11** | `14` *(Ep 15 interrupted by server restart)* / Best **Ep 10** |

---

## 2. Aggregate Validation Split Comparison (`val.csv`, 347 Images)

| Validation Metric | Baseline `ResNet18` (Ep 11) | Phase 1A `ResNet18-Reg` (Ep 11) | Phase 1B `EfficientNet-B0-Reg` (Ep 10) | Delta (1B vs Baseline) |
| :--- | :---: | :---: | :---: | :---: |
| **Val Macro F1** *(selection)* | `0.6073` | `0.5833` | **`0.6442`** | **`+0.0369`** |
| **Val Accuracy** | `0.6542` (`65.42%`) | `0.6427` (`64.27%`) | **`0.6715`** (`67.15%`) | **`+1.73 pp`** |
| **Val Weighted F1** | `0.6586` | `0.6303` | **`0.6701`** | **`+0.0115`** |
| **Val Macro Precision** | `0.6137` | `0.6268` | **`0.6419`** | **`+0.0282`** |
| **Val Macro Recall** | `0.6094` | `0.5710` | **`0.6553`** | **`+0.0459`** |
| **Val Loss** | `1.1457` | `1.1645` | **`1.0863`** *(Ep 12: `1.0858`)* | **`-0.0594`** *(Lower is better)* |
| **Train–Val Acc Gap (Best Ep)** | `+26.11 pp` (`0.9153 vs 0.6542`) | `+16.04 pp` (`0.8031 vs 0.6427`) | **`+9.92 pp`** (`0.7707 vs 0.6715`) | **Much lower overfitting** |
| **Train–Val F1 Gap (Best Ep)** | `+30.69 pp` (`0.9142 vs 0.6073`) | `+21.46 pp` (`0.7979 vs 0.5833`) | **`+9.77 pp`** (`0.7419 vs 0.6442`) | **`-20.92 pp` reduction** |

---

## 3. Class-Wise Validation Performance (`val.csv`, 347 Images)

| Class (Support) | Baseline Prec / Rec / F1 | Phase 1A `ResNet18-Reg` Prec / Rec / F1 | Phase 1B `EfficientNet-B0-Reg` Prec / Rec / F1 | Best Model on Val F1 |
| :--- | :---: | :---: | :---: | :--- |
| **ACK (`110`)** | 0.7130 / 0.7000 / 0.7064 | 0.6136 / **0.7364** / 0.6694 | 0.7117 / 0.7182 / **0.7149** | **EfficientNet-B0-Reg** |
| **BCC (`127`)** | **0.7281** / 0.6535 / 0.6888 | 0.6917 / 0.6535 / 0.6721 | 0.7265 / **0.6693** / **0.6967** | **EfficientNet-B0-Reg** |
| **NEV (`37`)** | **0.6364** / 0.7568 / **0.6914** | 0.6250 / 0.6757 / 0.6494 | 0.5660 / **0.8108** / 0.6667 | Baseline (`F1`), **EffNet (`Rec`)** |
| **MEL (`8`)** | 0.6667 / 0.5000 / 0.5714 | **0.8000** / 0.5000 / 0.6154 | 0.7500 / **0.7500** / **0.7500** | **EfficientNet-B0-Reg** *(6/8 caught)* |
| **SEK (`36`)** | 0.6486 / 0.6667 / **0.6575** | 0.6667 / **0.7222** / **0.6933** | **0.6970** / 0.6389 / 0.6667 | **ResNet18-Reg** |
| **SCC (`29`)** | 0.2895 / **0.3793** / 0.3284 | 0.3636 / 0.1379 / 0.2000 | **0.4000** / 0.3448 / **0.3704** | **EfficientNet-B0-Reg** |

---

## 4. Validation Confusion Matrices (Rows = Actual, Cols = Predicted)

### A. Baseline `ResNet18` (Epoch 11 — `val_acc=0.6542`, `val_f1=0.6073`)
```text
            ACK    BCC    NEV    MEL    SEK    SCC
ACK          77     15      4      0      5      9
BCC          22     83      5      0      0     17
NEV           1      2     28      1      5      0
MEL           0      0      1      4      3      0
SEK           1      3      6      1     24      1
SCC           7     11      0      0      0     11
```

### B. Phase 1A `ResNet18-Reg` (Epoch 11 — `val_acc=0.6427`, `val_f1=0.5833`)
```text
            ACK    BCC    NEV    MEL    SEK    SCC
ACK          81     18      4      0      2      5
BCC          35     83      5      0      2      2
NEV           2      4     25      1      5      0
MEL           0      0      1      4      3      0
SEK           2      3      5      0     26      0
SCC          12     12      0      0      1      4
```

### C. Phase 1B `EfficientNet-B0-Reg` (Epoch 10 — `val_acc=0.6715`, `val_f1=0.6442`)
```text
            ACK    BCC    NEV    MEL    SEK    SCC
ACK          79     16      6      0      2      7
BCC          22     85      9      0      3      8
NEV           1      2     30      1      3      0
MEL           0      0      0      6      2      0
SEK           2      3      7      1     23      0
SCC           7     11      1      0      0     10
```

---

## 5. Overfitting, Early Stopping & Key Findings

1. **Why Phase 1A (`ResNet18-Reg`) Improved Generalization Stability but Lost Macro F1 (`0.5833` vs `0.6073`):**
   - Overfitting dropped steeply (`train_acc` capped at `0.8318` vs `0.9383`, and `val_loss` stayed flat at `1.14–1.16` instead of rising to `1.1933`). `MEL` F1 improved (`0.5714 -> 0.6154`), `SEK` improved (`0.6575 -> 0.6933`), and `SCC` precision improved (`0.2895 -> 0.3636`).
   - However, under `backbone_lr=5e-5` + heavy crop/jitter/erasing + sqrt dampening (`SCC` weight `1.051` vs `1.996`), ResNet18 became overly conservative on `SCC` (`4/29` recalled -> `13.79%`, down from `11/29`), pulling overall `val_macro_f1` below baseline.
   - Early stopping did not trigger in 15 epochs (`patience=5` from best Epoch 11 left 4 epochs).
2. **Why Phase 1B (`EfficientNet-B0-Reg`) Won Across All Aggregate Validation Metrics (`0.6442` Macro F1):**
   - Controlled regularization matched **EfficientNet-B0**'s higher representational capacity cleanly: `val_macro_f1` improved to **`0.6442`** (`+0.0369` over Baseline), `val_acc` rose to **`0.6715`**, and `val_loss` dropped to **`1.0863`** with only a **`+9.77 pp`** train-val F1 gap at Epoch 10 (`0.7419` vs `0.6442`).
   - **`MEL` Validation Recall/F1 rose from `0.5000 / 0.5714` (`4/8`) to `0.7500 / 0.7500` (`6/8`)**, with **0** melanomas misclassified as `BCC` or `NEV` (the 2 misses were confused with pigmented `SEK`).
   - **`SCC` F1 rose from `0.3284` to `0.3704` (`P=0.4000`, `R=0.3448`)**, reducing `SCC` false positives from `27` (Baseline) to `15` while retaining `10/29` true positives.
   - *(Transparency Note: Phase 1B completed Epochs 1–14 cleanly before a runtime server restart interrupted Epoch 15; Epoch 10's best checkpoint was already saved and verified, while Epochs 11–14 scored `0.6196`, `0.6241`, `0.6253`, and `0.6233`.)*

---

## 6. Checkpoint Loading & Grad-CAM Compatibility Verification

Both experiment checkpoints loaded cleanly via `ai_engine.load_pytorch_checkpoint(...)` with exact preprocessing & dropout parity, and generated authentic Grad-CAM heatmaps & overlays on both real user-uploaded lesion images:

| Checkpoint | Image Case | Predicted Class (Conf) | Grad-CAM Available | Target Conv Layer |
| :--- | :--- | :--- | :---: | :--- |
| `experiments/resnet18_reg/weights.pth` | `ANL-2026-07651` | Basal Cell Carcinoma (`64.7%`) | `True` | `layer4.1.conv2` |
| `experiments/resnet18_reg/weights.pth` | `ANL-2026-68568` | Squamous Cell Carcinoma (`87.8%`) | `True` | `layer4.1.conv2` |
| `experiments/efficientnet_b0_reg/weights.pth` | `ANL-2026-07651` | Basal Cell Carcinoma (`59.9%`) | `True` | `features.8.0` |
| `experiments/efficientnet_b0_reg/weights.pth` | `ANL-2026-68568` | Squamous Cell Carcinoma (`86.9%`) | `True` | `features.8.0` |

---

## 7. Recommendation & Next Step (Awaiting Explicit Approval)

- **Recommended Candidate on Validation Results:** **Phase 1B (`efficientnet_b0_reg`, Epoch 10)** — highest validation Macro F1 (`0.6442`), highest validation accuracy (`67.15%`), lowest validation loss (`1.0863`), smallest generalization gap (`+9.77 pp` F1), highest `MEL` F1 (`0.7500`), and highest `SCC` F1 (`0.3704`).
- **Clinical Prototype Limitation Disclaimer:** With only `8` Melanoma and `29` SCC samples in validation (and smartphone image overlap between SCC/BCC/ACK), this remains a research/educational decision-support prototype and never replaces dermatologist examination or histopathology.
- **Pending User Approval:** `test.csv` (`346` held-out images) has NOT been evaluated yet. Please confirm if you approve evaluating **`efficientnet_b0_reg/weights.pth`** once on the held-out `test.csv` set (and, if test performance confirms improvement, promoting it to `backend/models/weights.pth` while archiving the original ResNet18 baseline safely).
