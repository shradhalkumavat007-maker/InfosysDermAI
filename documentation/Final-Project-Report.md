# DermAI: Complete Final Project Report
## AI-Powered Tele-Dermatology & Skin Disease Screening System

**Project**: DermAI Tele-Dermatology & Skin Lesion Screening Platform (Research Prototype)
**Status**: Active ResNet18 Model Verified, Security & RBAC Enforced, Live Grad-CAM (`layer4.1.conv2`) Active, 15/15 Backend Tests Passing

---

## 1. Executive Summary & Abstract

**DermAI** is a full-stack tele-dermatology and skin lesion screening platform built with a **React + TypeScript + Tailwind CSS** frontend and a **FastAPI + OpenCV + Pillow** backend backed by persistent atomic JSON and file artifact storage.

The platform connects three distinct roles—**Patient**, **Doctor (Clinician)**, and **Medical Administrator**—under cryptographic PBKDF2-SHA256 authentication, email OTP verification, and an administrative doctor credential approval gate. Patients can capture or upload skin lesion photos from desktop or mobile cameras, receive OpenCV image quality feedback and ABCD morphological screening results, inspect Grad-CAM explainability visualizations (when a trained CNN model is loaded, with an honest unavailability notice otherwise), book dermatological consultations, view history, and download A4 PDF clinical reports.

---

## 2. Architecture & Implemented Subsystems

```
[Client Web Browser: React 18 + TypeScript + Tailwind CSS]
                    │
                    ▼  (REST JSON / Multipart Upload + Bearer HMAC Token)
       [Nginx Reverse Proxy / Vite Dev Server]
                    │
                    ▼  (/api/v1/)
   [FastAPI Asynchronous ASGI Backend: Python 3.12, Port 8000]
    ├── Security & RBAC: PBKDF2-SHA256 (100k), HMAC-SHA256 Bearer Tokens, Role Guards
    ├── Email OTP & Recovery: 6-digit email verification & 1-hour password reset tokens
    ├── OpenCV Pipeline: Laplacian blur check, illumination/contrast check, ABCD segmentation
    ├── Explainability Engine: PyTorch CNN Grad-CAM & ViT Attention Rollout (honest fallback if no weights)
    └── PDF Engine: Pillow A4 Clinical Examination Report with embedded scan & Grad-CAM status
                    │
                    ▼
   [Persistent Store: backend/app/data/db.json + backend/app/data/uploads/<analysis_id>/]
```

---

## 3. Authentication, RBAC & Clinical Workflow

1. **Patient Registration & Verification**:
   - Collects Full Name, Email, Password/Confirm Password, Date of Birth (auto-calculated Age), Gender, and Mobile Number.
   - Prevents email/mobile autofill cross-contamination and validates formats on both frontend and Pydantic backend.
   - Supports 6-digit Email OTP verification (`/auth/send-verification`, `/auth/verify-email`) and forgot/reset password tokens.
2. **Doctor Registration & Admin Approval Gate**:
   - Doctors submit Full Name, Email, Password, Medical Registration Number, Qualification, Specialization, Experience, and Mobile Number.
   - Account enters `status: "pending_approval"` (`HTTP 403 Forbidden` on login until an Administrator approves the license via `/admin/doctors/{doctor_id}/approval`).
3. **Server-Side RBAC Enforcement**:
   - Admin endpoints (`/auth/users`, `/doctors/pending`, `/admin/doctors/{id}/approval`, `/admin/stats`) enforce `require_admin`.
   - Consultation note updates (`/appointments/{apt_id}/notes`) enforce `require_clinician_or_admin`.
   - Scans, analyses, Grad-CAM heatmaps, reports, PDFs, and appointments enforce `get_current_user` plus patient record ownership scoping.

---

## 4. Skin Lesion Quality Control, ABCD Analysis & Grad-CAM Explainability

- **Image Quality (`quality_check.py`)**: Evaluates sharpness via Laplacian variance, mean grayscale brightness, and dynamic contrast before morphological and CNN evaluation.
- **Inference Engine (`ai_engine.py`)**:
  - Serves the active **ResNet18** PyTorch model (`backend/models/weights.pth`) trained on the 6-class PAD-UFES-20 clinical dataset (`ACK`, `BCC`, `NEV`, `MEL`, `SEK`, `SCC`), selected over archived `EfficientNet-B0-Reg` due to superior held-out test performance (**66.47% Test Accuracy / 58.43% Macro F1** vs. **65.32% Test Accuracy / 55.66% Macro F1**).
  - Always computes deterministic **OpenCV ABCD Morphological metrics** alongside CNN predictions (and retains ABCD heuristic fallback `is_demonstration: True` if weights are absent).
- **Grad-CAM Explainability (`gradcam.py` & `GradCamViewer.tsx`)**:
  - Uses `CNNGradCAM` hooked directly onto ResNet18's target convolutional layer **`layer4.1.conv2`**, computes class-specific gradients, produces a `COLORMAP_JET` heatmap and 60/40 overlay, persists PNGs to `data/uploads/<analysis_id>/`, and renders side-by-side **Original Image | Grad-CAM Heatmap | Clinical Overlay** panels with PNG download buttons.
  - Strictly enforces architecture safety: never executes CNN Grad-CAM blindly on Vision Transformers (`classify_model_architecture`) and never fabricates synthetic heatmaps when trained weights are absent.

---

## 5. Tele-Dermatology, PDF Reports & Persistent Storage

- **Appointments**: Patients book consultations with approved dermatologists; doctors filter clinical queues and save non-prescriptive examination notes and follow-up timelines.
- **History & Comparison**: Patients view saved skin analyses, open `/analysis/:analysisId` for Overview/Grad-CAM inspection, and compare baseline vs follow-up scans side by side.
- **PDF Reports (`pdf_generator.py`)**: Generates 150 DPI A4 clinical reports containing patient details, image quality metrics, embedded skin image, ABCD scores, primary classification, Grad-CAM explainability status, clinician notes, and medical disclaimers.
- **Docker**: `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, and `docker-compose.yml` configure persistent volume mounting of `./backend/app/data` and `./backend/models` alongside healthchecks.

---

## 6. Final Model Selection, Scope Boundaries & Honest Limitations

- **Active Model Selection:** **ResNet18** (`backend/models/weights.pth`) remains the active DermAI model (**66.47%** held-out test accuracy, **58.43%** Macro F1), outperforming the archived `EfficientNet-B0-Reg` candidate (**65.32%** test accuracy, **55.66%** Macro F1, stored untouched under `backend/models/experiments/efficientnet_b0_reg/`).
- **Research Prototype & Non-Clinical Status:** **DermAI is a research/educational decision-support prototype and has not completed independent clinical validation.** Held-out evaluation is strictly dataset-based on PAD-UFES-20 (`346` patient-disjoint test images; `MEL` $n=8$, `SCC` $n=29$ carry small-sample uncertainty). Clinical screening alerts do not constitute medical diagnoses.
- Docker daemon (`docker_engine` Windows named pipe) is not running in this environment, so `docker compose` runtime execution remains unverified locally despite valid Docker configuration files.
- Refer to [FINAL_COMPLETION_REPORT.md](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/documentation/FINAL_COMPLETION_REPORT.md), [11-Model-Evaluation-Report.md](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/documentation/11-Model-Evaluation-Report.md), and `documentation/test-results/` for exact executed evaluation and test outputs.
