# DermAI — Model Improvement Analysis & Experimentation Plan (PAD-UFES-20)

**Status:** Analysis Complete — **Awaiting User Approval Before Retraining**
**Baseline Preserved:** `backend/models/weights.pth` (ResNet18, Epoch 11), `training_history.json`, and `test_evaluation.json` remain unmodified.
**Data Hygiene:** Analysis performed strictly on `train.csv` (`1,605` images / `966` patients), `val.csv` (`347` images / `204` patients), `training_history.json`, and the single recorded baseline `test_evaluation.json`. Held-out `test.csv` (`346` images) was not re-evaluated or tuned against.

---

## 1. Confusion Matrix & False Negative Diagnosis (ResNet18 Baseline)

Baseline held-out metrics (`346` images): **Accuracy = `66.47%`**, **Macro F1 = `58.43%`**, **Weighted F1 = `66.53%`**.

| Class | Support | Precision | Recall | F1 | False Negatives (Missed) | Primary Confusions (from Confusion Matrix) |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **ACK** | 110 | 0.7642 | 0.7364 | 0.7500 | 29 (26.4%) | 17 -> BCC, 8 -> SCC |
| **BCC** | 127 | 0.6992 | 0.6772 | 0.6880 | 41 (32.3%) | 17 -> SCC, 15 -> ACK, 7 -> NEV |
| **NEV** | 37 | 0.6444 | 0.7838 | 0.7073 | 8 (21.6%) | 4 -> SEK, 2 -> BCC |
| **MEL** | 8 | 0.6000 | 0.3750 | **0.4615** | **5 (62.5%)** | **3 -> BCC**, 1 -> NEV *(Low Risk)*, 1 -> SEK *(Low Risk)* |
| **SEK** | 35 | 0.7222 | 0.7429 | 0.7324 | 9 (25.7%) | 6 -> NEV, 2 -> ACK |
| **SCC** | 29 | 0.1613 | 0.1724 | **0.1667** | **24 (82.8%)** | **14 -> BCC (48.3%)**, **7 -> ACK (24.1%)**, 2 -> SEK, 1 -> NEV |

### Why SCC and MEL Underperform
1. **SCC (`F1 = 0.1667`, 24/29 missed):**
   - **Clinical Visual Overlap:** In unmagnified smartphone clinical images, ulcerated/crusted **SCC** closely mimics **BCC** (`14` missed as BCC) and hyperkeratotic/erythematous **ACK** (`7` missed as ACK; ACK is often an intraepithelial precursor to SCC). Meanwhile `17` actual BCCs and `8` ACKs were falsely predicted as SCC (`26` false positives -> precision `16.13%`).
   - **Class Imbalance:** `BCC` (`591` train imgs) + `ACK` (`510` train imgs) outnumber `SCC` (`134` train imgs) **8.2:1**.
2. **MEL (`F1 = 0.4615`, 5/8 missed):**
   - **Severe Data Scarcity:** `train.csv` contains only **`36` MEL images across `25` unique lesions/patients** (`val.csv` has only `8` images across `6` lesions/patients).
   - **25% Low-Risk Triage Misses (`2/8`):** `1` Melanoma was predicted as `NEV` and `1` as `SEK` (plus `3` as `BCC`).
   - **16.4× Weight Spike:** Linear inverse-frequency loss assigned `MEL` weight **`7.431`** vs `BCC` **`0.453`** — causing unstable gradient spikes and memorization of the 25 training photos.

---

## 2. Patient-Level Train vs Validation Distributions

Inspected on `train.csv` + `val.csv` (`1,952` images total; `0` patient overlap):
- **Train (`1,605` imgs / `966` patients / `1,209` lesions, `1.33` imgs/lesion):** `BCC: 591 (363 pts)`, `ACK: 510 (370 pts)`, `NEV: 170 (129 pts)`, `SEK: 164 (124 pts)`, `SCC: 134 (95 pts)`, `MEL: 36 (25 pts)`.
- **Validation (`347` imgs / `204` patients / `278` lesions, `1.25` imgs/lesion):** `BCC: 127 (77 pts)`, `ACK: 110 (79 pts)`, `NEV: 37 (27 pts)`, `SEK: 36 (27 pts)`, `SCC: 29 (20 pts)`, `MEL: 8 (6 pts)`.
- **Validation Sensitivity Warning:** Because `MEL` only has `8` validation images (`6` lesions), a single prediction flip changes validation `MEL` F1 by ~10%, creating ~`0.017` variance in `val_macro_f1`. Multi-seed or **k-fold patient-level CV** / **EMA or smoothed Macro F1** reduces validation checkpoint noise.

---

## 3. Overfitting Check (`training_history.json`)

| Metric | Epoch 01 | Epoch 05 *(Min Val Loss)* | Epoch 11 *(Best Val F1)* | Epoch 12 *(Final)* | Generalization Gap (Ep 12) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Train Loss / Val Loss** | 1.3708 / 1.1100 | 0.5106 / **1.0014** | 0.2005 / 1.1457 | 0.1726 / **1.1933** | Val loss rising after Ep 5 |
| **Train Acc / Val Acc** | 0.4561 / 0.5648 | 0.7913 / 0.6282 | 0.9153 / **0.6542** | 0.9383 / 0.6484 | **+29.0 pp** |
| **Train F1 / Val F1** | 0.3968 / 0.5178 | 0.7739 / 0.5869 | 0.9142 / **0.6073** | 0.9409 / 0.5482 | **+39.3 pp** |

**Diagnosis:** Clear **high-variance overfitting** after Epoch 5 (`train_acc = 93.8%`, `train_f1 = 94.1%` vs `val_loss = 1.1933`, `val_f1` collapsing to `0.5482` at Epoch 12).

---

## 4. Pipeline Audit (Weights, Augmentation, Preprocessing, LR)

1. **Class Weights:** Inverse-frequency `N / (K * N_c)` creates a `16.4×` ratio (`7.431` MEL vs `0.453` BCC). **Fix:** Test **square-root / smoothed class weights** `(N / N_c)^0.5` (`~4.0×` max ratio) + **label smoothing (`0.05`)** or **Focal Loss (`gamma=2.0`)** to calibrate confidence and curb minority gradient explosion.
2. **Augmentation (`train_cnn.py`):** Currently ONLY 50% horizontal and vertical flips! **Fix:** Add controlled dermatology-safe augmentations (`RandomResizedCrop(224, scale=(0.75, 1.0))`, random 90°/±25° rotation, mild `ColorJitter(brightness=0.15, contrast=0.15, saturation=0.15, hue=0.03)`, and gentle `RandomErasing(p=0.2)` to simulate hair/shadow occlusion).
3. **Preprocessing:** `363/1,952` (`18.6%`) train+val images are non-square (`max AR 1.16`); `1,232/1,952` are RGBA with uniform `alpha=255` (`0/300` sampled `<255`). Direct squashing (`cv2.resize` to `224×224`) introduces slight distortion, whereas `Resize(256)` + `CenterCrop(224)` (for val/test/inference) paired with `RandomResizedCrop(224)` (for train) preserves lesion geometry consistently.
4. **Learning Rate & Schedule:** Constant `lr=1e-4` across all `11.2M` weights with `weight_decay=1e-4`. **Fix:** Warmup + **differential learning rate** (`backbone: 5e-5`, `classifier head: 3e-4`), higher weight decay (`1e-2` with AdamW), **CosineAnnealingLR**, and **early stopping (`patience=5` on `val_macro_f1`)**.

---

## 5. PAD-UFES-20 Metadata Leakage & Safety Assessment (Train+Val Analysis)

| Metadata Group | Non-Missing (`train+val`) | Safe for Model? | Evidence & Leakage Assessment |
| :--- | :---: | :---: | :--- |
| **`biopsed`** | 100.0% (`1952/1952`) | **NO — SEVERE LEAKAGE** | `True` for **100%** of `BCC` (`718/718`), `MEL` (`44/44`), `SCC` (`163/163`), vs only `25% ACK`, `22% NEV`, `7% SEK`. Represents post-triage clinical decision, unavailable at screening time. |
| **`gender`, `fitspatrick`, `diameter_1/2`, `skin_cancer_history`, `cancer_history`, `smoke`, `drink`, `pesticide`** | **65.4%** (`1277/1952` — exact same rows!) | **CAUTION / AVOID AS RAW** | Missingness (`34.6%`) is strongly correlated with biopsy/clinic encounter type (`grew`/`changed` have `230 UNK` in BCC & `67 UNK` in SCC vs `5` in ACK). Encoding "missing" would leak triage cohort. |
| **`age`**, **`region`** | **100.0%** (`1952/1952`) | **YES (Safe Prior)** | `NEV` mean age **`35.4y`** vs `SCC` **`68.3y`** / `BCC` **`63.4y`** / `ACK` **`62.0y`**. `region` matches DermAI's existing `body_location` selector (`FOREARM/FACE` vs `BACK`). |
| **`bleed`**, **`elevation`**, **`itch`**, **`hurt`** | **99.5%–99.9%** | **YES (Optional Multimodal)** | `bleed=True`: `55% BCC`, `29% SCC` vs `0% MEL`, `1% NEV`, `3.5% SEK`, `13% ACK`. `elevation=True`: `84% BCC`, `80% SCC` vs `28% ACK`, `28% MEL`. Must be optional/gracefully imputed if used in `UploadPage.tsx`. |

---

## 6. Phased Improvement Plan (For Your Approval)

All experiments below will:
- **Preserve** the current baseline (`backend/models/weights.pth`, `training_history.json`, `test_evaluation.json`) untouched (e.g., archiving baseline to `backend/models/baseline_resnet18/` before testing candidates, or training candidates in `backend/models/experiments/<run_name>/`).
- **Evaluate model selection strictly on `train.csv` + `val.csv`** (keeping `test.csv` completely locked until one winning model is approved for final test verification).

### Phase 1 — Image-Only Regularization & Backbone Experiments (Zero UI/API Schema Changes)
1. **Run A (`resnet18_reg`):** ResNet18 with controlled augmentation (`RandomResizedCrop`, rotation `±25°`, mild `ColorJitter`, `RandomErasing`), **sqrt class weights** + **label smoothing (`0.05`)**, differential AdamW (`backbone lr=5e-5`, `head lr=3e-4`, `weight_decay=1e-2`), `CosineAnnealingLR`, Dropout `0.4`.
2. **Run B (`efficientnet_b0_reg`):** **EfficientNet-B0** (already supported in `cnn_model.py` & `gradcam.py` -> targets `features` final `nn.Conv2d`) trained under the exact same patient splits, image-only augmentation, cosine schedule, and smoothed weights to compare Macro F1 and `SCC`/`MEL` validation recall against `ResNet18`.
   - *(Note: On CPU, ResNet18 took ~6.5 min/epoch; EfficientNet-B0 with 15 epochs or early stopping typically takes ~8–10 min/epoch -> ~1.5–2 hrs on CPU, or faster with `patience=4`/`epochs=15` and `torch.set_num_threads`.)*

### Phase 2 — Optional Safe Metadata Fusion (Only After Phase 1)
- Compare adding a lightweight **MLP fusion branch** using **ONLY the 100%-safe pre-screening features** (`age`, `region` -> mapped to `body_location`, `bleed`, `elevation`, `itch`, `hurt` — strictly excluding `biopsed` and correlated-missingness columns), with random metadata dropout (`p=0.3`) during training so inference degrades gracefully if a patient uploads only a photo without symptom checkboxes.

### Proposed Next Action (Awaiting Confirmation)
Please confirm how you would like to proceed:
1. **Run Phase 1A (`resnet18_reg`)** first (~15 epochs with early stopping, image-only, saving to `backend/models/experiments/resnet18_reg/`) and compare validation metrics against the saved ResNet18 baseline (`val_macro_f1 = 0.6073`, `val_acc = 0.6542`), **or**
2. **Run Phase 1A + Phase 1B (`resnet18_reg` and `efficientnet_b0_reg`)** sequentially and present a validation comparison table before touching `test.csv`, **or**
3. Include **Phase 2 multimodal fusion** (`age` + `region` + symptom flags) as a follow-up experiment.
