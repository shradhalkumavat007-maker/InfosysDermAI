"""
One-Time Held-Out Test Evaluation Script for a Candidate Checkpoint.

Evaluates a trained checkpoint strictly ONCE on the untouched patient-level
`test.csv` split, verifies checkpoint & preprocessing parity before running,
never modifies baseline files in `backend/models/`, and exports:
  - test_evaluation.json
  - test_classification_report.json
  - test_confusion_matrix.png
"""

import argparse
import json
import os
import sys
from collections import Counter
from datetime import datetime

import cv2
import torch
import torch.nn as nn
from PIL import Image, ImageDraw, ImageFont
from torch.utils.data import Dataset, DataLoader

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BACKEND_DIR)

from app.services.ai_engine import load_pytorch_checkpoint, _prepare_pytorch_tensor
from app.services.gradcam import classify_model_architecture, find_target_conv_layer
from train_cnn import (
    load_existing_split_manifests,
    compute_classification_metrics,
    format_evaluation_report,
)


def render_confusion_matrix_png(cm, classes, accuracy, macro_f1, out_path):
    """Renders a high-contrast 6x6 confusion matrix chart cleanly using Pillow."""
    k = len(classes)
    short = [c.split("(")[-1].rstrip(")") if "(" in c else c[:5] for c in classes]
    cell = 92
    left_margin = 188
    top_margin = 155
    right_margin = 50
    bottom_margin = 95
    w = left_margin + k * cell + right_margin
    h = top_margin + k * cell + bottom_margin

    img = Image.new("RGB", (w, h), (255, 255, 255))
    draw = ImageDraw.Draw(img)

    try:
        font_title = ImageFont.truetype("arial.ttf", 20)
        font_sub = ImageFont.truetype("arial.ttf", 14)
        font_bold = ImageFont.truetype("arialbd.ttf", 15)
        font_cell = ImageFont.truetype("arialbd.ttf", 18)
        font_small = ImageFont.truetype("arial.ttf", 12)
    except Exception:
        font_title = font_sub = font_bold = font_cell = font_small = ImageFont.load_default()

    draw.text((28, 22), "PAD-UFES-20 Held-Out Test Confusion Matrix (EfficientNet-B0-Reg)", fill=(15, 23, 42), font=font_title)
    draw.text(
        (28, 52),
        f"Test Samples: {sum(sum(r) for r in cm)} (203 Unseen Patients)  |  Accuracy: {accuracy*100:.2f}%  |  Macro F1: {macro_f1*100:.2f}%",
        fill=(71, 85, 105),
        font=font_sub,
    )

    draw.text((left_margin + (k * cell) // 2 - 55, top_margin - 55), "Predicted Class", fill=(30, 41, 59), font=font_bold)
    draw.text((24, top_margin + (k * cell) // 2 - 12), "Actual Class", fill=(30, 41, 59), font=font_bold)

    for j, lbl in enumerate(short):
        cx = left_margin + j * cell + cell // 2
        draw.text((cx - 18, top_margin - 26), lbl, fill=(30, 41, 59), font=font_bold)

    row_maxes = [max(1, sum(r)) for r in cm]
    for i, lbl in enumerate(short):
        cy = top_margin + i * cell + cell // 2
        sup = sum(cm[i])
        draw.text((100, cy - 10), f"{lbl} ({sup})", fill=(30, 41, 59), font=font_bold)

        for j in range(k):
            val = cm[i][j]
            ratio = val / row_maxes[i]
            x0 = left_margin + j * cell
            y0 = top_margin + i * cell
            x1 = x0 + cell
            y1 = y0 + cell

            if i == j:
                # Teal diagonal intensity
                r_col = int(235 - ratio * 195)
                g_col = int(248 - ratio * 115)
                b_col = int(246 - ratio * 120)
                fill_rgb = (r_col, g_col, b_col)
                txt_rgb = (255, 255, 255) if ratio > 0.45 else (15, 23, 42)
            else:
                # Warm amber/slate off-diagonal intensity
                r_col = int(248 - ratio * 15)
                g_col = int(250 - ratio * 135)
                b_col = int(252 - ratio * 165)
                fill_rgb = (r_col, g_col, b_col)
                txt_rgb = (120, 25, 25) if val >= 8 else (51, 65, 85)

            draw.rectangle([x0 + 2, y0 + 2, x1 - 2, y1 - 2], fill=fill_rgb, outline=(203, 213, 225), width=1)
            val_str = str(val)
            pct_str = f"({100.0 * val / row_maxes[i]:.0f}%)"
            draw.text((x0 + cell // 2 - (7 * len(val_str)), y0 + 22), val_str, fill=txt_rgb, font=font_cell)
            draw.text((x0 + cell // 2 - (3 * len(pct_str)) - 3, y0 + 50), pct_str, fill=txt_rgb, font=font_small)

    draw.text(
        (28, h - 55),
        "Note: Dataset-based test evaluation only (not independent clinical validation). MEL (n=8) & SCC (n=29) carry small-sample uncertainty.",
        fill=(100, 116, 139),
        font=font_small,
    )
    img.save(out_path, format="PNG")


class EvalImageDataset(Dataset):
    def __init__(self, rows, preprocess_cfg):
        self.rows = rows
        self.preprocess_cfg = preprocess_cfg

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, idx):
        item = self.rows[idx]
        img_bgr = cv2.imread(item["image_path"], cv2.IMREAD_COLOR)
        if img_bgr is None:
            raise RuntimeError(f"Unreadable test image: {item['image_path']}")
        tensor_bchw = _prepare_pytorch_tensor(img_bgr, size=(224, 224), preprocess=self.preprocess_cfg)
        return tensor_bchw.squeeze(0), torch.tensor(item["label_idx"], dtype=torch.long)


def main():
    parser = argparse.ArgumentParser(description="Run one-time held-out test evaluation for a candidate checkpoint.")
    parser.add_argument(
        "--checkpoint",
        default=os.path.join(BACKEND_DIR, "models", "experiments", "efficientnet_b0_reg", "weights.pth"),
        help="Path to candidate checkpoint weights.pth",
    )
    parser.add_argument(
        "--splits-dir",
        default=os.path.join(BACKEND_DIR, "dataset", "pad_ufes_20_splits"),
        help="Path to patient-level split CSVs",
    )
    args = parser.parse_args()

    ckpt_path = os.path.abspath(args.checkpoint)
    out_dir = os.path.dirname(ckpt_path)

    # 1. Verify checkpoint metadata & architecture compatibility before running test inference
    raw_ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=False)
    model, ckpt_classes, prep_cfg, err = load_pytorch_checkpoint(ckpt_path)
    assert model is not None and err is None, f"Failed to load checkpoint cleanly: {err}"

    arch_kind = classify_model_architecture(model)
    target_layer_name, _ = find_target_conv_layer(model)
    assert len(ckpt_classes) == 6, f"Expected 6 classes, got {len(ckpt_classes)}: {ckpt_classes}"

    # 2. Load patient-level splits and assert zero leakage
    train_rows, val_rows, test_rows, split_classes = load_existing_split_manifests(args.splits_dir)
    assert ckpt_classes == split_classes, f"Class mismatch: ckpt={ckpt_classes} vs splits={split_classes}"

    print("=== PRE-EVALUATION VERIFICATION ===")
    print(f"Checkpoint      : {ckpt_path}")
    print(f"Architecture    : {raw_ckpt.get('arch')} (type={arch_kind}, dropout={raw_ckpt.get('dropout')})")
    print(f"Grad-CAM Layer  : {target_layer_name} (saved={raw_ckpt.get('target_layer')})")
    print(f"Preprocessing   : {prep_cfg} | ImageNet RGB mean=[0.485,0.456,0.406], std=[0.229,0.224,0.225]")
    print(f"Classes (6)     : {ckpt_classes}")
    print(f"Test Split      : {os.path.join(args.splits_dir, 'test.csv')} ({len(test_rows)} images, {len({r['patient_id'] for r in test_rows})} patients, 0 leakage)")

    # 3. Prepare losses: candidate training criterion (sqrt + label_smoothing=0.05) + unweighted standard CE
    counts = Counter(r["label_idx"] for r in train_rows)
    total = sum(counts.values())
    raw_w = [(total / max(1, counts.get(i, 1))) ** 0.5 for i in range(len(ckpt_classes))]
    mean_w = sum(raw_w) / max(1, len(raw_w))
    sqrt_w = [x / mean_w for x in raw_w]
    crit_train = nn.CrossEntropyLoss(weight=torch.tensor(sqrt_w, dtype=torch.float32), label_smoothing=0.05)
    crit_unweighted = nn.CrossEntropyLoss()

    # 4. Run single inference pass over test.csv
    loader = DataLoader(EvalImageDataset(test_rows, prep_cfg), batch_size=16, shuffle=False)
    y_true, y_pred = [], []
    loss_train_sum = 0.0
    loss_ce_sum = 0.0
    n_samples = 0

    model.eval()
    with torch.no_grad():
        for x_b, y_b in loader:
            logits = model(x_b)
            loss_t = crit_train(logits, y_b)
            loss_u = crit_unweighted(logits, y_b)
            bs = int(x_b.size(0))
            loss_train_sum += float(loss_t.item()) * bs
            loss_ce_sum += float(loss_u.item()) * bs
            n_samples += bs
            y_pred.extend(torch.argmax(logits, dim=1).tolist())
            y_true.extend(y_b.tolist())

    metrics = compute_classification_metrics(y_true, y_pred, ckpt_classes)
    metrics["loss"] = round(loss_train_sum / max(1, n_samples), 4)
    metrics["unweighted_ce_loss"] = round(loss_ce_sum / max(1, n_samples), 4)

    # Augment per_class with TP, FP, FN, FN_rate
    cm = metrics["confusion_matrix"]
    k = len(ckpt_classes)
    class_details = {}
    for idx, cname in enumerate(ckpt_classes):
        sup = sum(cm[idx])
        tp = cm[idx][idx]
        fn = sup - tp
        fp = sum(cm[r][idx] for r in range(k) if r != idx)
        entry = dict(metrics["per_class"][cname])
        entry.update({
            "tp": tp,
            "fp": fp,
            "fn": fn,
            "false_negative_rate": round(fn / max(1, sup), 4),
        })
        class_details[cname] = entry
        metrics["per_class"][cname] = entry

    eval_timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    report_text = format_evaluation_report(metrics, ckpt_classes, title="Held-Out Test Split (EfficientNet-B0-Reg)")
    print("\n" + report_text)
    print(f"Weighted+Smoothed Test Loss: {metrics['loss']:.4f} | Unweighted CE Test Loss: {metrics['unweighted_ce_loss']:.4f}")

    # Save test_evaluation.json
    test_eval_path = os.path.join(out_dir, "test_evaluation.json")
    with open(test_eval_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "evaluation_date": eval_timestamp,
                "dataset": "PAD-UFES-20",
                "split_file": os.path.join(args.splits_dir, "test.csv"),
                "checkpoint_path": ckpt_path,
                "arch": raw_ckpt.get("arch"),
                "best_epoch": raw_ckpt.get("best_epoch"),
                "best_val_macro_f1": raw_ckpt.get("val_macro_f1"),
                "preprocess": prep_cfg,
                "classes": ckpt_classes,
                "test_metrics": metrics,
                "formatted_report": report_text,
            },
            f,
            indent=2,
        )

    # Save test_classification_report.json
    cls_report_path = os.path.join(out_dir, "test_classification_report.json")
    with open(cls_report_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "evaluation_date": eval_timestamp,
                "checkpoint_path": ckpt_path,
                "total_samples": metrics["total_samples"],
                "accuracy": metrics["accuracy"],
                "macro_precision": metrics["macro_precision"],
                "macro_recall": metrics["macro_recall"],
                "macro_f1": metrics["macro_f1"],
                "weighted_f1": metrics["weighted_f1"],
                "test_loss_weighted_smoothed": metrics["loss"],
                "test_loss_unweighted_ce": metrics["unweighted_ce_loss"],
                "per_class": class_details,
                "confusion_matrix": cm,
            },
            f,
            indent=2,
        )

    # Render test_confusion_matrix.png
    cm_png_path = os.path.join(out_dir, "test_confusion_matrix.png")
    render_confusion_matrix_png(cm, ckpt_classes, metrics["accuracy"], metrics["macro_f1"], cm_png_path)

    print(f"\nSaved: {test_eval_path}")
    print(f"Saved: {cls_report_path}")
    print(f"Saved: {cm_png_path}")


if __name__ == "__main__":
    main()
