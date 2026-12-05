# DermAI — Final Held-Out Test Comparison: Baseline ResNet18 vs Phase 1B EfficientNet-B0-Reg

**Evaluation Date:** `2026-12-03 20:30:53`
**Test Split Evaluated:** `backend/dataset/pad_ufes_20_splits/test.csv` (`346` images, `203` unseen patients, `0` patient leakage)
**Active Model Status:** **No model promoted yet.** Original `backend/models/weights.pth` (ResNet18) and candidate `backend/models/experiments/efficientnet_b0_reg/weights.pth` both remain intact awaiting user decision.

> **Important Scope & Clinical Disclaimer:**
> This comparison reflects a **dataset-based evaluation on PAD-UFES-20 (`346` test images)**, **not** an independent multi-center clinical validation study. Because **`MEL` (`n = 8`)** and **`SCC` (`n = 29`)** have small test supports, their precision, recall, and F1 scores carry substantial statistical uncertainty. Neither model is claimed to be clinically diagnostic or ready for autonomous medical use; DermAI remains a research/educational clinical decision-support prototype.

---

## 1. Overall Held-Out Test Metrics (`test.csv`, `n = 346`)

| Metric | Baseline `ResNet18` (`backend/models/weights.pth`) | Candidate `EfficientNet-B0-Reg` (`experiments/efficientnet_b0_reg/weights.pth`) | Difference (Candidate vs Baseline) |
| :--- | :---: | :---: | :---: |
| **Test Accuracy** | **`66.47%`** (`0.6647`, 230/346) | `65.32%` (`0.6532`, 226/346) | `-1.15 pp` |
| **Test Macro F1** | **`58.43%`** (`0.5843`) | `55.66%` (`0.5566`) | `-2.77 pp` |
| **Test Weighted F1** | **`66.53%`** (`0.6653`) | `65.24%` (`0.6524`) | `-1.29 pp` |
| **Test Macro Precision** | **`0.5985`** | `0.5684` | `-0.0301` |
| **Test Macro Recall** | **`0.5813`** | `0.5628` | `-0.0185` |
| **Test Loss** | `1.2983` *(linear inverse CE)* | `1.1374` *(sqrt-weighted + `0.05` smoothing)* / **`0.9105`** *(unweighted CE)* | *Different loss formulations* |

> **Honest Assessment:** Despite winning cleanly on the `val.csv` validation split (`val_macro_f1 = 0.6442` vs `0.6073`, `val_acc = 67.15%` vs `65.42%`), **EfficientNet-B0-Reg did NOT outperform Baseline ResNet18 on aggregate held-out Test Accuracy (`65.32%` vs `66.47%`) or Test Macro F1 (`55.66%` vs `58.43%`)**. It achieved modest gains on **MEL**, **SCC**, and **ACK**, but suffered a major recall drop on **SEK (`Seborrheic Keratosis`)** that pulled overall Macro F1 and NEV/MEL precision down.

---

## 2. Class-Wise Precision, Recall, F1, Support & False Negatives (`n = 346`)

| Class (Support) | Baseline P / R / F1 (FN) | Candidate EffNet-B0 P / R / F1 (FN, FN Rate) | F1 Delta |
| :--- | :---: | :---: | :---: |
| **ACK (`110`)** | 0.7642 / 0.7364 / 0.7500 (`29` FN, `26.4%`) | **0.8095 / 0.7727 / 0.7907** (`25` FN, `22.7%`) | **`+4.07 pp`** |
| **BCC (`127`)** | **0.6992** / 0.6772 / **0.6880** (`41` FN, `32.3%`) | 0.6850 / **0.6850** / 0.6850 (`40` FN, `31.5%`) | `-0.30 pp` |
| **NEV (`37`)** | **0.6444** / 0.7838 / **0.7073** (`8` FN, `21.6%`) | 0.5273 / 0.7838 / 0.6304 (`8` FN, `21.6%`) | `-7.69 pp` |
| **MEL (`8`)** *(small support!)* | **0.6000** / 0.3750 / 0.4615 (`5` FN, `62.5%`) | 0.5000 / **0.5000 / 0.5000** (`4` FN, `50.0%`) | **`+3.85 pp`** *(±1 case = 12.5%)* |
| **SEK (`35`)** | **0.7222 / 0.7429 / 0.7324** (`9` FN, `25.7%`) | 0.6818 / 0.4286 / 0.5263 (`20` FN, `57.1%`) | **`-20.61 pp`** |
| **SCC (`29`)** *(small support!)* | 0.1613 / 0.1724 / 0.1667 (`24` FN, `82.8%`) | **0.2069 / 0.2069 / 0.2069** (`23` FN, `79.3%`) | **`+4.02 pp`** |

---

## 3. Confusion Matrix Comparison (Rows = Actual, Columns = Predicted)

### A. Candidate `EfficientNet-B0-Reg` (`test_confusion_matrix.png`)
```text
            ACK    BCC    NEV    MEL    SEK    SCC
ACK          85     16      3      0      2      4
BCC          13     87      8      0      0     19
NEV           0      4     29      0      4      0
MEL           0      2      2      4      0      0
SEK           2      2     12      4     15      0
SCC           5     16      1      0      1      6
```

### B. Baseline `ResNet18` (`backend/models/test_evaluation.json`)
```text
            ACK    BCC    NEV    MEL    SEK    SCC
ACK          81     17      1      1      2      8
BCC          15     86      7      1      1     17
NEV           1      2     29      0      4      1
MEL           0      3      1      3      1      0
SEK           2      1      6      0     26      0
SCC           7     14      1      0      2      5
```

---

## 4. Deep-Dive on MEL, SCC & SEK Failures

1. **`MEL` (`Support = 8` — Very High Statistical Variance):**
   - EfficientNet-B0-Reg detected **`4/8` (`50.0%` recall, `4` false negatives)** vs Baseline ResNet18's **`3/8` (`37.5%` recall, `5` false negatives)**.
   - However, `2` of the `4` missed melanomas were classified as **`NEV` (Low Risk)** and `2` as `BCC`; meanwhile `4` `SEK` lesions were falsely flagged as `MEL` (`MEL Precision = 50.0%`). Because `n = 8`, a single sample accounts for `12.5 pp` of recall, so this difference (`+1` TP) is not statistically conclusive.
2. **`SCC` (`Support = 29` — High Visual Overlap with BCC/ACK):**
   - EfficientNet-B0-Reg improved slightly from `5/29` (`16.67%` F1) to **`6/29` (`20.69%` F1)**, reducing `ACK`/`BCC`/`NEV` false negatives by only `1` (`23/29 = 79.3%` still missed: **`16` predicted as `BCC`**, **`5` as `ACK`**, `1` as `NEV`, `1` as `SEK`), while producing `23` false positives (`19` BCCs, `4` ACKs). Distinguishing SCC from BCC/ACK from image pixels alone remains a major challenge on unmagnified clinical photos.
3. **Why Overall Macro F1 Dropped (`55.66%` vs `58.43%`) — `SEK` Regression:**
   - On `test.csv`, EfficientNet-B0-Reg misclassified **`12/35` `SEK` cases as `NEV`** and **`4/35` as `MEL`** (`SEK Recall = 42.86%` vs Baseline `74.29%`, `20` false negatives vs `9`). That single shift lowered `SEK` F1 by **`-20.61 pp`** and `NEV` precision by `-11.71 pp`.

---

## 5. Promotion Decision Options (Awaiting User Approval)

- **Neither checkpoint strictly dominates across all classes:**
  - **Keep `ResNet18` (`backend/models/weights.pth`) active** if prioritizing overall held-out test Accuracy (`66.47%`), Macro F1 (`58.43%`), Weighted F1 (`66.53%`), and benign `SEK`/`NEV` specificity.
  - **Promote `EfficientNet-B0-Reg` (`experiments/efficientnet_b0_reg/weights.pth`)** ONLY if prioritizing higher `ACK` (`79.07%` F1), slightly higher `SCC` (`20.69%` vs `16.67%` F1), and `+1` `MEL` recall (`4/8` vs `3/8`) alongside better validation loss/overfitting control, at the cost of `-1.15 pp` test accuracy and `-20.61 pp` `SEK` F1.
- Both checkpoints remain untouched and ready for your instruction.
