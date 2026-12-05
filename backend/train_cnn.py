"""
DermAI PAD-UFES-20 Real Dataset CNN Training & Patient-Split Pipeline

Designed specifically for the actual PAD-UFES-20 dataset structure under `backend/dataset/`:
    backend/dataset/zr7vgbcyr2-1/
      metadata.csv                  (columns: patient_id, lesion_id, img_id, diagnostic, ...)
      images/
        imgs_part_1/imgs_part_1/*.png
        imgs_part_2/imgs_part_2/*.png
        imgs_part_3/imgs_part_3/*.png

Features:
- Discovers PAD-UFES-20 metadata.csv automatically (patient_id, lesion_id, img_id, diagnostic).
- Builds stratified PATIENT-LEVEL train / val / test splits (default 70% / 15% / 15%)
  so no patient appears in more than one split (zero patient/lesion data leakage).
- Saves split manifests cleanly into `backend/dataset/pad_ufes_20_splits/` without modifying
  original dataset files or archives.
- Trains a PyTorch CNN (`build_cnn_model` from `app.services.cnn_model`) using identical
  ImageNet RGB 224x224 normalization to `ai_engine._prepare_pytorch_tensor()`.
- Saves best validation checkpoint to `backend/models/weights.pth` with architecture metadata
  and evaluates on the held-out patient-level test set + verifies Grad-CAM on real images.

IMPORTANT: Never creates fake images, synthetic labels, or dummy weights.
"""

import argparse
import csv
import json
import os
import random
import sys
from collections import Counter, defaultdict
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BACKEND_DIR)

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".bmp", ".webp"}

PAD_UFES_LABELS: Dict[str, str] = {
    "ACK": "Actinic Keratosis (ACK)",
    "BCC": "Basal Cell Carcinoma (BCC)",
    "MEL": "Melanoma (MEL)",
    "NEV": "Melanocytic Nevus (NEV)",
    "SCC": "Squamous Cell Carcinoma (SCC)",
    "SEK": "Seborrheic Keratosis (SEK)",
}


def canonicalize_pad_ufes_label(raw_dx: str) -> str:
    code = raw_dx.strip().upper()
    return PAD_UFES_LABELS.get(code, raw_dx.strip())


def find_pad_ufes_csv(data_dir: str, explicit_csv: Optional[str] = None) -> str:
    if explicit_csv and os.path.isfile(explicit_csv):
        return explicit_csv
    candidates = [
        os.path.join(data_dir, "metadata.csv"),
        os.path.join(data_dir, "zr7vgbcyr2-1", "metadata.csv"),
    ]
    for c in candidates:
        if os.path.isfile(c):
            return c
    for walk_root, _dirs, files in os.walk(data_dir):
        if "metadata.csv" in files:
            return os.path.join(walk_root, "metadata.csv")
    raise FileNotFoundError(
        f"Could not locate PAD-UFES-20 'metadata.csv' inside '{data_dir}'."
    )


def index_images_by_filename(search_root: str) -> Tuple[Dict[str, str], Dict[str, List[str]]]:
    """Recursively indexes extracted image files by exact filename without reading ZIPs destructively."""
    lookup: Dict[str, str] = {}
    duplicates: Dict[str, List[str]] = defaultdict(list)
    for walk_root, _dirs, files in os.walk(search_root):
        if "pad_ufes_20_splits" in walk_root:
            continue
        for fname in files:
            if os.path.splitext(fname)[1].lower() in IMAGE_EXTS:
                full = os.path.join(walk_root, fname)
                duplicates[fname].append(full)
                if fname not in lookup:
                    lookup[fname] = full
    dup_only = {k: v for k, v in duplicates.items() if len(v) > 1}
    return lookup, dup_only


def load_pad_ufes_records(
    data_dir: str, metadata_csv: Optional[str] = None
) -> Tuple[List[Dict[str, Any]], List[str], List[str], Dict[str, List[str]]]:
    """
    Loads PAD-UFES-20 metadata.csv records and resolves each `img_id` to its file on disk.
    Returns (records, classes, missing_img_ids, duplicate_files).
    """
    csv_path = find_pad_ufes_csv(data_dir, metadata_csv)
    dataset_base = os.path.dirname(csv_path)
    image_lookup, duplicate_files = index_images_by_filename(dataset_base)

    records: List[Dict[str, Any]] = []
    missing_img_ids: List[str] = []

    with open(csv_path, "r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        required_cols = {"patient_id", "lesion_id", "diagnostic", "img_id"}
        if not reader.fieldnames or not required_cols.issubset(set(reader.fieldnames)):
            raise ValueError(
                f"CSV '{csv_path}' is missing expected PAD-UFES-20 columns {required_cols}. "
                f"Found columns: {reader.fieldnames}"
            )
        for row in reader:
            img_id = (row.get("img_id") or "").strip()
            patient_id = (row.get("patient_id") or "").strip()
            lesion_id = (row.get("lesion_id") or "").strip()
            diag_raw = (row.get("diagnostic") or "").strip().upper()
            if not img_id or not patient_id or not diag_raw:
                continue
            img_path = image_lookup.get(img_id)
            if not img_path or not os.path.isfile(img_path):
                missing_img_ids.append(img_id)
                continue
            records.append(
                {
                    "patient_id": patient_id,
                    "lesion_id": lesion_id,
                    "img_id": img_id,
                    "diagnostic_code": diag_raw,
                    "label_name": canonicalize_pad_ufes_label(diag_raw),
                    "biopsed": (row.get("biopsed") or "").strip(),
                    "region": (row.get("region") or "").strip(),
                    "image_path": img_path,
                }
            )

    classes = sorted({r["label_name"] for r in records})
    class_to_idx = {name: i for i, name in enumerate(classes)}
    for r in records:
        r["label_idx"] = class_to_idx[r["label_name"]]

    return records, classes, missing_img_ids, duplicate_files


def create_patient_level_splits(
    records: List[Dict[str, Any]],
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    seed: int = 42,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], List[Dict[str, Any]], Dict[str, Any]]:
    """
    Stratified group split grouped strictly by `patient_id`.
    Guarantees zero overlap of `patient_id` across train / validation / test sets
    while balancing rare classes (especially MEL) proportionally across all 3 splits.
    """
    if abs((train_ratio + val_ratio + test_ratio) - 1.0) > 1e-6:
        raise ValueError("train_ratio + val_ratio + test_ratio must equal 1.0.")

    rng = random.Random(seed)
    by_patient: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    class_totals = Counter()
    for r in records:
        by_patient[r["patient_id"]].append(r)
        class_totals[r["label_name"]] += 1

    # Assign rarest-class patients first so every split receives rare lesions (e.g. MEL)
    def patient_sort_key(pid: str):
        patient_rows = by_patient[pid]
        rarest_count = min(class_totals[r["label_name"]] for r in patient_rows)
        return (rarest_count, -len(patient_rows), rng.random())

    patient_ids = list(by_patient.keys())
    rng.shuffle(patient_ids)
    patient_ids.sort(key=patient_sort_key)

    ratios = {"train": train_ratio, "val": val_ratio, "test": test_ratio}
    split_records: Dict[str, List[Dict[str, Any]]] = {"train": [], "val": [], "test": []}
    split_class_counts: Dict[str, Counter] = {s: Counter() for s in ratios}
    split_patient_sets: Dict[str, set] = {s: set() for s in ratios}

    for pid in patient_ids:
        p_rows = by_patient[pid]
        p_counts = Counter(r["label_name"] for r in p_rows)

        # Pick the split maximizing relative deficit across this patient's classes + total size
        best_split = "train"
        best_score = -1e18
        for split_name, ratio in ratios.items():
            # Sum normalized class deficits weighted inversely by global class rarity
            score = 0.0
            for cls_name, cnt in p_counts.items():
                target_cls = class_totals[cls_name] * ratio
                current_cls = split_class_counts[split_name][cls_name]
                deficit = (target_cls - current_cls) / max(1.0, target_cls)
                score += deficit * cnt
            target_total = len(records) * ratio
            total_deficit = (target_total - len(split_records[split_name])) / max(1.0, target_total)
            score += 0.25 * total_deficit
            if score > best_score:
                best_score = score
                best_split = split_name

        split_patient_sets[best_split].add(pid)
        split_records[best_split].extend(p_rows)
        for cls_name, cnt in p_counts.items():
            split_class_counts[best_split][cls_name] += cnt

    # Safety assertions: strictly zero patient leakage
    assert split_patient_sets["train"].isdisjoint(split_patient_sets["val"])
    assert split_patient_sets["train"].isdisjoint(split_patient_sets["test"])
    assert split_patient_sets["val"].isdisjoint(split_patient_sets["test"])

    summary = {
        "total_images": len(records),
        "total_patients": len(by_patient),
        "seed": seed,
        "ratios": ratios,
        "patient_overlap_count": 0,
        "splits": {
            s: {
                "images": len(split_records[s]),
                "patients": len(split_patient_sets[s]),
                "class_counts": dict(sorted(split_class_counts[s].items())),
            }
            for s in ("train", "val", "test")
        },
    }
    return split_records["train"], split_records["val"], split_records["test"], summary


def save_split_manifests(
    splits_dir: str,
    train_rows: List[Dict[str, Any]],
    val_rows: List[Dict[str, Any]],
    test_rows: List[Dict[str, Any]],
    summary: Dict[str, Any],
) -> None:
    os.makedirs(splits_dir, exist_ok=True)
    fieldnames = [
        "patient_id",
        "lesion_id",
        "img_id",
        "diagnostic_code",
        "label_name",
        "label_idx",
        "biopsed",
        "region",
        "image_path",
    ]
    for name, rows in [("train", train_rows), ("val", val_rows), ("test", test_rows)]:
        out_csv = os.path.join(splits_dir, f"{name}.csv")
        with open(out_csv, "w", encoding="utf-8", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            writer.writeheader()
            for r in rows:
                writer.writerow({k: r.get(k, "") for k in fieldnames})

    with open(os.path.join(splits_dir, "split_summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)


def load_existing_split_manifests(
    splits_dir: str,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], List[Dict[str, Any]], List[str]]:
    """
    Loads pre-generated patient-level train.csv, val.csv, and test.csv manifests
    and asserts zero patient_id overlap across splits.
    """
    loaded: Dict[str, List[Dict[str, Any]]] = {}
    for split_name in ("train", "val", "test"):
        csv_path = os.path.join(splits_dir, f"{split_name}.csv")
        if not os.path.isfile(csv_path):
            raise FileNotFoundError(f"Missing split manifest: {csv_path}")
        rows: List[Dict[str, Any]] = []
        with open(csv_path, "r", encoding="utf-8", newline="") as f:
            reader = csv.DictReader(f)
            for r in reader:
                img_path = (r.get("image_path") or "").strip()
                if not img_path or not os.path.isfile(img_path):
                    raise FileNotFoundError(f"Split '{split_name}' references missing image: {img_path}")
                rows.append(
                    {
                        "patient_id": (r.get("patient_id") or "").strip(),
                        "lesion_id": (r.get("lesion_id") or "").strip(),
                        "img_id": (r.get("img_id") or "").strip(),
                        "diagnostic_code": (r.get("diagnostic_code") or "").strip(),
                        "label_name": (r.get("label_name") or "").strip(),
                        "label_idx": int(r["label_idx"]),
                        "biopsed": (r.get("biopsed") or "").strip(),
                        "region": (r.get("region") or "").strip(),
                        "image_path": img_path,
                    }
                )
        loaded[split_name] = rows

    tr_pats = {r["patient_id"] for r in loaded["train"]}
    va_pats = {r["patient_id"] for r in loaded["val"]}
    te_pats = {r["patient_id"] for r in loaded["test"]}
    assert tr_pats.isdisjoint(va_pats), "Patient leakage detected between train and val!"
    assert tr_pats.isdisjoint(te_pats), "Patient leakage detected between train and test!"
    assert va_pats.isdisjoint(te_pats), "Patient leakage detected between val and test!"

    idx_to_name = {}
    for split_rows in loaded.values():
        for r in split_rows:
            idx_to_name[r["label_idx"]] = r["label_name"]
    classes = [idx_to_name[i] for i in sorted(idx_to_name)]
    return loaded["train"], loaded["val"], loaded["test"], classes


def compute_classification_metrics(
    y_true: List[int], y_pred: List[int], class_names: List[str]
) -> Dict[str, Any]:
    n = len(y_true)
    k = len(class_names)
    accuracy = sum(1 for yt, yp in zip(y_true, y_pred) if yt == yp) / max(1, n)
    cm = [[0 for _ in range(k)] for _ in range(k)]
    for yt, yp in zip(y_true, y_pred):
        if 0 <= yt < k and 0 <= yp < k:
            cm[yt][yp] += 1

    per_class = {}
    f1_scores = []
    prec_scores = []
    rec_scores = []
    weighted_f1_sum = 0.0
    for idx, cls_name in enumerate(class_names):
        tp = cm[idx][idx]
        fp = sum(cm[r][idx] for r in range(k) if r != idx)
        fn = sum(cm[idx][c] for c in range(k) if c != idx)
        support = sum(cm[idx])
        prec = tp / max(1, tp + fp)
        rec = tp / max(1, tp + fn)
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
        f1_scores.append(f1)
        prec_scores.append(prec)
        rec_scores.append(rec)
        weighted_f1_sum += f1 * support
        per_class[cls_name] = {
            "support": support,
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1": round(f1, 4),
        }
    return {
        "total_samples": n,
        "accuracy": round(accuracy, 4),
        "macro_precision": round(sum(prec_scores) / max(1, k), 4),
        "macro_recall": round(sum(rec_scores) / max(1, k), 4),
        "macro_f1": round(sum(f1_scores) / max(1, k), 4),
        "weighted_f1": round(weighted_f1_sum / max(1, n), 4),
        "per_class": per_class,
        "confusion_matrix": cm,
    }


def format_evaluation_report(
    metrics: Dict[str, Any], class_names: List[str], title: str = "Held-Out Test Split"
) -> str:
    lines = [f"Classification Report ({title}):", "-" * 74]
    lines.append(f"{'Class':32s} {'Support':>7s} {'Prec':>8s} {'Recall':>8s} {'F1':>8s}")
    lines.append("-" * 74)
    for cls_name in class_names:
        row = metrics["per_class"][cls_name]
        lines.append(
            f"{cls_name:32s} {row['support']:7d} {row['precision']:8.4f} {row['recall']:8.4f} {row['f1']:8.4f}"
        )
    lines.append("-" * 74)
    lines.append(
        f"{'Macro Average':32s} {metrics['total_samples']:7d} "
        f"{metrics['macro_precision']:8.4f} {metrics['macro_recall']:8.4f} {metrics['macro_f1']:8.4f}"
    )
    lines.append(f"Overall Test Accuracy: {metrics['accuracy']:.4f} | Weighted F1: {metrics['weighted_f1']:.4f}")
    lines.append("\nConfusion Matrix (Rows = Actual, Cols = Predicted):")
    short = [c.split("(")[-1].rstrip(")") if "(" in c else c[:5] for c in class_names]
    lines.append(f"{'':8s}" + "".join(f"{s:>7s}" for s in short))
    for i, s in enumerate(short):
        lines.append(f"{s:8s}" + "".join(f"{val:7d}" for val in metrics["confusion_matrix"][i]))
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description="Prepare PAD-UFES-20 patient splits and train DermAI CNN")
    parser.add_argument(
        "--data-dir",
        default=os.path.join(BACKEND_DIR, "dataset"),
        help="Root directory containing PAD-UFES-20 zr7vgbcyr2-1/metadata.csv & images/.",
    )
    parser.add_argument("--metadata-csv", default=None, help="Explicit path to PAD-UFES-20 metadata.csv.")
    parser.add_argument(
        "--splits-dir",
        default=os.path.join(BACKEND_DIR, "dataset", "pad_ufes_20_splits"),
        help="Destination folder for patient-level train/val/test CSV manifests.",
    )
    parser.add_argument("--prepare-splits-only", action="store_true", help="Create & verify patient splits without training.")
    parser.add_argument("--regenerate-splits", action="store_true", help="Recompute patient-level splits from metadata.csv.")
    parser.add_argument("--verify-only", action="store_true", help="Verify PyTorch, splits, preprocessing, and model without starting training.")
    parser.add_argument("--arch", default="resnet18", help="CNN architecture (resnet18, resnet34, resnet50, efficientnet_b0, custom_derm_cnn).")
    parser.add_argument("--epochs", type=int, default=15, help="Training epochs.")
    parser.add_argument("--batch-size", type=int, default=16, help="Mini-batch size.")
    parser.add_argument("--lr", type=float, default=1e-4, help="Uniform AdamW learning rate (used when backbone-lr/head-lr unset).")
    parser.add_argument("--backbone-lr", type=float, default=None, help="Optional differential LR for convolutional backbone.")
    parser.add_argument("--head-lr", type=float, default=None, help="Optional differential LR for classifier head.")
    parser.add_argument("--weight-decay", type=float, default=1e-4, help="AdamW weight decay.")
    parser.add_argument("--dropout", type=float, default=0.3, help="Classifier head dropout probability.")
    parser.add_argument("--label-smoothing", type=float, default=0.0, help="CrossEntropyLoss label smoothing.")
    parser.add_argument("--weight-mode", choices=["inverse", "sqrt"], default="inverse", help="Class weighting strategy.")
    parser.add_argument("--aug-mode", choices=["basic", "clinical"], default="basic", help="Data augmentation & eval resize strategy.")
    parser.add_argument("--scheduler", choices=["none", "cosine"], default="none", help="Learning rate scheduler.")
    parser.add_argument("--patience", type=int, default=0, help="Early stopping patience on val_macro_f1 (0 disables).")
    parser.add_argument("--skip-test", action="store_true", help="Do not evaluate against held-out test.csv (save validation report instead).")
    parser.add_argument("--seed", type=int, default=42, help="Random seed for patient splits and training.")
    parser.add_argument("--no-pretrained", action="store_true", help="Disable ImageNet pretrained initialization.")
    parser.add_argument(
        "--output",
        default=os.path.join(BACKEND_DIR, "models", "weights.pth"),
        help="Destination checkpoint path.",
    )
    args = parser.parse_args()

    split_files_exist = all(
        os.path.isfile(os.path.join(args.splits_dir, f"{s}.csv"))
        for s in ("train", "val", "test")
    )

    if split_files_exist and not args.regenerate_splits and not args.prepare_splits_only:
        train_rows, val_rows, test_rows, classes = load_existing_split_manifests(args.splits_dir)
        print(
            f"Loaded existing patient-level splits from '{args.splits_dir}': "
            f"train={len(train_rows)}, val={len(val_rows)}, test={len(test_rows)} (held out), classes={len(classes)}"
        )
    else:
        if not os.path.isdir(args.data_dir):
            print(f"ERROR: Dataset directory does not exist: '{args.data_dir}'", file=sys.stderr)
            sys.exit(1)

        records, classes, missing_ids, duplicate_files = load_pad_ufes_records(args.data_dir, args.metadata_csv)
        if missing_ids:
            print(f"WARNING: {len(missing_ids)} CSV rows had missing images on disk.")
        if duplicate_files:
            print(f"WARNING: {len(duplicate_files)} duplicate filenames found on disk.")

        train_rows, val_rows, test_rows, summary = create_patient_level_splits(records, seed=args.seed)
        save_split_manifests(args.splits_dir, train_rows, val_rows, test_rows, summary)
        print(f"Patient-level splits written to: {args.splits_dir}")
        print(json.dumps(summary, indent=2))

    if args.prepare_splits_only:
        return

    try:
        import torch
        import torch.nn as nn
        from torch.utils.data import Dataset, DataLoader
    except ImportError as exc:
        print(
            "ERROR: PyTorch ('torch') is required to train the CNN model.\n"
            "Install deep learning dependencies inside backend venv first:\n"
            "  .\\venv\\Scripts\\python.exe -m pip install -r requirements-dl.txt\n"
            f"Details: {exc}",
            file=sys.stderr,
        )
        sys.exit(1)

    from PIL import Image
    from torchvision import transforms
    from app.services.cnn_model import build_cnn_model, get_differential_param_groups
    from app.services.ai_engine import _prepare_pytorch_tensor, load_pytorch_checkpoint
    from app.services.gradcam import find_target_conv_layer, generate_explainability_heatmap

    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)

    eval_preprocess_cfg: Dict[str, Any] = (
        {"eval_resize": 256, "crop_size": 224} if args.aug_mode == "clinical" else {}
    )

    class PadUfesDataset(Dataset):
        def __init__(self, rows: List[Dict[str, Any]], augment: bool = False):
            self.rows = rows
            self.augment = augment
            self.mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
            self.std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
            self.clinical_train_tf = transforms.Compose([
                transforms.RandomResizedCrop(224, scale=(0.75, 1.0), ratio=(0.9, 1.1)),
                transforms.RandomHorizontalFlip(p=0.5),
                transforms.RandomVerticalFlip(p=0.5),
                transforms.RandomRotation(degrees=25),
                transforms.ColorJitter(brightness=0.15, contrast=0.15, saturation=0.15, hue=0.03),
                transforms.ToTensor(),
                transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
                transforms.RandomErasing(p=0.2, scale=(0.02, 0.12)),
            ])

        def __len__(self) -> int:
            return len(self.rows)

        def __getitem__(self, idx: int):
            item = self.rows[idx]
            img_bgr = cv2.imread(item["image_path"], cv2.IMREAD_COLOR)
            if img_bgr is None:
                raise RuntimeError(f"Unreadable dataset image: {item['image_path']}")

            if self.augment and args.aug_mode == "clinical":
                pil_rgb = Image.fromarray(cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB))
                tensor_chw = self.clinical_train_tf(pil_rgb)
                return tensor_chw.float(), torch.tensor(item["label_idx"], dtype=torch.long)

            if self.augment:
                resized = cv2.resize(img_bgr, (224, 224), interpolation=cv2.INTER_CUBIC)
                if random.random() < 0.5:
                    resized = cv2.flip(resized, 1)
                if random.random() < 0.5:
                    resized = cv2.flip(resized, 0)
                rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
                norm = (rgb - self.mean) / self.std
                chw = np.transpose(norm, (2, 0, 1))
                return torch.from_numpy(chw).float(), torch.tensor(item["label_idx"], dtype=torch.long)

            # Eval split uses exact ai_engine._prepare_pytorch_tensor preprocessing for 100% parity
            tensor_bchw = _prepare_pytorch_tensor(img_bgr, size=(224, 224), preprocess=eval_preprocess_cfg)
            return tensor_bchw.squeeze(0), torch.tensor(item["label_idx"], dtype=torch.long)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training PAD-UFES-20 CNN '{args.arch}' on device: {device} (dropout={args.dropout}, aug={args.aug_mode})")

    model = build_cnn_model(
        arch=args.arch,
        num_classes=len(classes),
        pretrained=not args.no_pretrained,
        dropout=args.dropout,
    ).to(device)

    target_layer_name, _ = find_target_conv_layer(model)
    print(f"Verified Grad-CAM target convolutional layer: {target_layer_name}")

    train_loader = DataLoader(PadUfesDataset(train_rows, augment=True), batch_size=args.batch_size, shuffle=True)
    val_loader = DataLoader(PadUfesDataset(val_rows, augment=False), batch_size=args.batch_size, shuffle=False)
    # Test set loader intentionally NOT created or touched until explicit final candidate evaluation.

    counts = Counter(r["label_idx"] for r in train_rows)
    total = sum(counts.values())
    if args.weight_mode == "sqrt":
        raw_weights = [(total / max(1, counts.get(i, 1))) ** 0.5 for i in range(len(classes))]
        mean_w = sum(raw_weights) / max(1, len(raw_weights))
        norm_weights = [w / mean_w for w in raw_weights]
    else:
        norm_weights = [total / max(1, len(classes) * counts.get(i, 1)) for i in range(len(classes))]

    weights_tensor = torch.tensor(norm_weights, dtype=torch.float32, device=device)
    print(f"Class weighting mode='{args.weight_mode}': {[round(float(w), 3) for w in norm_weights]} | label_smoothing={args.label_smoothing}")
    criterion = nn.CrossEntropyLoss(weight=weights_tensor, label_smoothing=args.label_smoothing)

    if args.backbone_lr is not None and args.head_lr is not None:
        param_groups = get_differential_param_groups(model, args.backbone_lr, args.head_lr)
        optimizer = torch.optim.AdamW(param_groups, weight_decay=args.weight_decay)
        print(f"Optimizer: AdamW differential LR (backbone={args.backbone_lr}, head={args.head_lr}, wd={args.weight_decay})")
    else:
        optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=args.weight_decay)
        print(f"Optimizer: AdamW uniform LR (lr={args.lr}, wd={args.weight_decay})")

    scheduler = (
        torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=args.epochs, eta_min=1e-6)
        if args.scheduler == "cosine"
        else None
    )

    if args.verify_only:
        import torchvision
        sample_ds = PadUfesDataset(train_rows[:2], augment=False)
        sample_x, sample_y = sample_ds[0]
        model.eval()
        with torch.no_grad():
            out_logits = model(sample_x.unsqueeze(0).to(device))
        print("=== READINESS VERIFICATION PASSED ===")
        print(f"torch={torch.__version__}, torchvision={torchvision.__version__}, cuda={torch.cuda.is_available()}")
        print(f"Classes ({len(classes)}): {classes}")
        print(f"Loss Weights: {[round(float(w), 3) for w in weights_tensor.cpu().tolist()]}")
        print(f"Sample Tensor Shape: {tuple(sample_x.shape)}, Label: {int(sample_y)} ({classes[int(sample_y)]})")
        print(f"ResNet Logits Shape: {tuple(out_logits.shape)}, Grad-CAM Target Conv Layer: {target_layer_name}")
        print(f"Held-out Test Split ({len(test_rows)} images) untouched.")
        return

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True)

    output_dir = os.path.dirname(os.path.abspath(args.output))
    os.makedirs(output_dir, exist_ok=True)
    best_val_macro_f1 = -1.0
    best_epoch = 0
    epochs_without_improve = 0
    history: List[Dict[str, Any]] = []

    def evaluate_loader(loader):
        model.eval()
        y_true, y_pred = [], []
        loss_sum = 0.0
        n_samples = 0
        with torch.no_grad():
            for x_b, y_b in loader:
                x_b, y_b = x_b.to(device), y_b.to(device)
                logits = model(x_b)
                loss = criterion(logits, y_b)
                loss_sum += float(loss.item()) * x_b.size(0)
                n_samples += int(x_b.size(0))
                preds = torch.argmax(logits, dim=1).cpu().tolist()
                y_pred.extend(preds)
                y_true.extend(y_b.cpu().tolist())
        metrics = compute_classification_metrics(y_true, y_pred, classes)
        metrics["loss"] = round(loss_sum / max(1, n_samples), 4)
        return metrics

    try:
        for epoch in range(1, args.epochs + 1):
            model.train()
            running_loss = 0.0
            y_true_tr, y_pred_tr = [], []
            for x_b, y_b in train_loader:
                x_b, y_b = x_b.to(device), y_b.to(device)
                optimizer.zero_grad()
                logits = model(x_b)
                loss = criterion(logits, y_b)
                loss.backward()
                optimizer.step()
                running_loss += float(loss.item()) * x_b.size(0)
                y_pred_tr.extend(torch.argmax(logits.detach(), dim=1).cpu().tolist())
                y_true_tr.extend(y_b.cpu().tolist())

            if scheduler is not None:
                scheduler.step()

            train_loss = round(running_loss / max(1, len(train_rows)), 4)
            train_metrics = compute_classification_metrics(y_true_tr, y_pred_tr, classes)
            val_metrics = evaluate_loader(val_loader)
            current_lrs = [round(pg["lr"], 7) for pg in optimizer.param_groups]

            epoch_entry = {
                "epoch": epoch,
                "train_loss": train_loss,
                "train_accuracy": train_metrics["accuracy"],
                "train_macro_f1": train_metrics["macro_f1"],
                "val_loss": val_metrics["loss"],
                "val_accuracy": val_metrics["accuracy"],
                "val_macro_f1": val_metrics["macro_f1"],
                "lrs": current_lrs,
            }
            history.append(epoch_entry)
            print(
                f"Epoch {epoch:02d}/{args.epochs} | "
                f"train_loss={train_loss:.4f} train_acc={train_metrics['accuracy']:.4f} train_f1={train_metrics['macro_f1']:.4f} | "
                f"val_loss={val_metrics['loss']:.4f} val_acc={val_metrics['accuracy']:.4f} val_f1={val_metrics['macro_f1']:.4f}",
                flush=True,
            )

            if val_metrics["macro_f1"] > best_val_macro_f1:
                best_val_macro_f1 = val_metrics["macro_f1"]
                best_epoch = epoch
                epochs_without_improve = 0
                torch.save(
                    {
                        "dataset": "PAD-UFES-20",
                        "arch": args.arch,
                        "dropout": args.dropout,
                        "preprocess": eval_preprocess_cfg,
                        "classes": classes,
                        "input_size": [224, 224],
                        "target_layer": target_layer_name,
                        "best_epoch": best_epoch,
                        "val_loss": val_metrics["loss"],
                        "val_accuracy": val_metrics["accuracy"],
                        "val_macro_f1": val_metrics["macro_f1"],
                        "model_state_dict": model.state_dict(),
                    },
                    args.output,
                )
            else:
                epochs_without_improve += 1
                if args.patience > 0 and epochs_without_improve >= args.patience:
                    print(
                        f"Early stopping triggered at epoch {epoch} (no val_macro_f1 improvement for {args.patience} epochs; best={best_val_macro_f1:.4f} at epoch {best_epoch}).",
                        flush=True,
                    )
                    break
    except (MemoryError, RuntimeError) as exc:
        err_msg = str(exc)
        if isinstance(exc, MemoryError) or "out of memory" in err_msg.lower() or "alloc" in err_msg.lower():
            print(
                f"\nERROR: Memory allocation failure occurred with batch_size={args.batch_size}: {err_msg}\n"
                "Stopped safely without changing settings. Recommend retrying with a smaller batch size (e.g. --batch-size 8).",
                file=sys.stderr,
            )
            sys.exit(2)
        raise

    history_path = os.path.join(output_dir, "training_history.json")
    with open(history_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "arch": args.arch,
                "epochs_requested": args.epochs,
                "epochs_ran": len(history),
                "batch_size": args.batch_size,
                "dropout": args.dropout,
                "label_smoothing": args.label_smoothing,
                "weight_mode": args.weight_mode,
                "aug_mode": args.aug_mode,
                "scheduler": args.scheduler,
                "backbone_lr": args.backbone_lr if args.backbone_lr is not None else args.lr,
                "head_lr": args.head_lr if args.head_lr is not None else args.lr,
                "weight_decay": args.weight_decay,
                "device": str(device),
                "best_epoch": best_epoch,
                "best_val_macro_f1": best_val_macro_f1,
                "early_stopped": args.patience > 0 and epochs_without_improve >= args.patience,
                "history": history,
            },
            f,
            indent=2,
        )
    print(f"Saved training history to: {history_path}")
    print(f"Best checkpoint from epoch {best_epoch} (val_macro_f1={best_val_macro_f1:.4f}) saved at: {args.output}")

    # Always generate full validation evaluation report & confusion matrix for best checkpoint
    reloaded_model, reloaded_classes, reloaded_prep, reload_err = load_pytorch_checkpoint(args.output)
    assert reloaded_model is not None and reload_err is None, f"Checkpoint reload failed: {reload_err}"
    model = reloaded_model.to(device)
    val_metrics = evaluate_loader(val_loader)
    val_report_text = format_evaluation_report(val_metrics, reloaded_classes, title="Validation Split")
    print("\n=== VALIDATION EVALUATION (BEST CHECKPOINT) ===")
    print(val_report_text)

    val_eval_path = os.path.join(output_dir, "val_evaluation.json")
    with open(val_eval_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "dataset": "PAD-UFES-20",
                "arch": args.arch,
                "best_epoch": best_epoch,
                "best_val_macro_f1": best_val_macro_f1,
                "classes": reloaded_classes,
                "preprocess": reloaded_prep,
                "val_metrics": val_metrics,
                "formatted_report": val_report_text,
            },
            f,
            indent=2,
        )
    print(f"Saved validation evaluation report & confusion matrix to: {val_eval_path}")

    # Verify Grad-CAM on validation sample
    if val_rows:
        sample_row = val_rows[0]
        sample_bgr = cv2.imread(sample_row["image_path"], cv2.IMREAD_COLOR)
        if sample_bgr is not None:
            model_cpu = model.to("cpu").eval()
            sample_tensor = _prepare_pytorch_tensor(sample_bgr, preprocess=reloaded_prep)
            hm = generate_explainability_heatmap(
                model=model_cpu,
                input_tensor=sample_tensor,
                original_bgr=sample_bgr,
                predicted_class_name=sample_row["label_name"],
            )
            print(f"Grad-CAM checkpoint verification: available={hm.get('available')}, layer={hm.get('target_layer')}, model_type={hm.get('model_type')}")

    if args.skip_test:
        print("Skipped held-out test.csv evaluation (--skip-test active).")
        return

    # Load best checkpoint and evaluate ONCE on patient-disjoint held-out test set
    test_loader = DataLoader(PadUfesDataset(test_rows, augment=False), batch_size=args.batch_size, shuffle=False)
    model = model.to(device)
    test_metrics = evaluate_loader(test_loader)
    report_text = format_evaluation_report(test_metrics, reloaded_classes, title="Held-Out Test Split")
    print("\n=== HELD-OUT PATIENT-DISJOINT TEST EVALUATION ===")
    print(report_text)

    eval_path = os.path.join(output_dir, "test_evaluation.json")
    with open(eval_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "dataset": "PAD-UFES-20",
                "arch": args.arch,
                "best_epoch": best_epoch,
                "best_val_macro_f1": best_val_macro_f1,
                "classes": reloaded_classes,
                "test_metrics": test_metrics,
                "formatted_report": report_text,
            },
            f,
            indent=2,
        )
    print(f"Saved held-out test evaluation to: {eval_path}")


if __name__ == "__main__":
    main()
