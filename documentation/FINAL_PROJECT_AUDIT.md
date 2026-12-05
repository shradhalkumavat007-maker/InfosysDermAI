# DermAI – Complete Project Audit (Milestones 1 to 4)

**Audit Date**: December 1, 2026
**Workspace Audited**: `c:\Users\win11\Downloads\Infosys\DermAI-main`
**Audit Method**: Direct inspection of frontend (`frontend/src/`), backend (`backend/app/`), database (`backend/app/data/db.json`), Python virtual environment (`backend/venv/`), Docker manifests, and `documentation/`.

---

## Executive Summary

The DermAI platform has a functional React + TypeScript frontend, a FastAPI backend, PBKDF2-SHA256 authentication with doctor admin-approval gating, OpenCV image quality validation & ABCD morphological feature analysis, appointment scheduling, and Pillow-based clinical PDF generation.

However, a deep technical inspection uncovered **critical gaps and bugs** across AI model execution, Grad-CAM explainability, backend API authorization, route implementations, and prior documentation accuracy:

1. **No Trained Deep Learning Weights or DL Runtime Installed**: `torch`, `torchvision`, `timm`, and `tensorflow` are not installed in `backend/venv`, and `backend/models/` does not exist (`weights.pth` is absent). The `if has_weights:` branch in `backend/app/services/ai_engine.py` was a placeholder stub returning a static confidence (`0.92`).
2. **Missing Grad-CAM Heatmap Pipeline & UI**: Neither Grad-CAM hook computation (CNN convolutional layer activation/gradient capture) nor a side-by-side **Original / Heatmap / Overlay** viewer existed anywhere in the backend or frontend.
3. **Broken `/analysis/:analysisId` Route**: `AnalysisPage` in `frontend/src/pages/analysis/UploadPage.tsx` simply rendered `<UploadPage />`, completely ignoring `:analysisId` and preventing patients or doctors from viewing saved scan results and heatmaps.
4. **Backend API RBAC Gaps**: While frontend `<ProtectedRoute>` enforced UI roles and `/api/v1/auth/me` checked Bearer tokens, clinical and admin API endpoints (`/auth/users`, `/doctors/pending`, `/admin/doctors/{id}/approval`, `/admin/stats`, `/analyses`, `/reports`, `/reports/{id}/pdf`, `/appointments/{id}/notes`) did not enforce `Depends(get_current_user)` or role checks at the FastAPI route layer.
5. **Documentation Accuracy Gap**: `documentation/11-Model-Evaluation-Report.md` and `documentation/reports/clinical-evaluation-summary.md` previously reported empirical ISIC benchmark confusion matrices and metrics as if a trained CNN had been evaluated inside this project. Those claims are unsubstantiated by any trained weights in this repository and must be replaced with honest architectural/baseline reporting.
6. **Docker Daemon Not Verified Live**: Dockerfiles and `docker-compose.yml` exist and Docker CLI (`29.9.2`) is installed, but the Docker Desktop engine daemon (`//./pipe/docker_engine`) is not running/reachable in the current environment, so live container builds and health checks remain unverified at runtime.

---

## 1. Detailed Feature Audit Matrix (Milestone 1 – Milestone 4)

| Area | Feature / Requirement | Audit Status | Observed Reality in Codebase |
| :--- | :--- | :---: | :--- |
| **Auth & Users** | Patient Registration (Name, Email, Password, Confirm, DOB, Auto-Age, Gender, Mobile) | **Working** *(Fixed)* | Works via `POST /api/v1/auth/register`. Added client/server mobile format guard, email OTP check, and unpacked 422 errors (fixed `[object Object]`). |
| **Auth & Users** | Doctor Registration & Admin Approval Gate | **Working** | `POST /api/v1/auth/register-doctor` sets `status: "pending_approval"` (`token: None`). Pending doctors are blocked at login with HTTP 403 until approved in `/admin`. |
| **Auth & Users** | Admin Login & Restricted Registration | **Working** | Provisioned via `ADMIN_EMAIL` / `ADMIN_INITIAL_PASSWORD` in `backend/app/core/config.py`; public admin registration does not exist. |
| **Auth & Users** | Password Hashing, Token Auth, Forgot/Reset Password | **Working** | Salted PBKDF2-SHA256 (`100,000` rounds) in `security.py`; HMAC-SHA256 signed JWT tokens; 1-hour reset tokens via `/auth/forgot-password` and `/auth/reset-password`. |
| **Security** | Backend Endpoint RBAC Enforcement | **Incomplete / Bug** | `/auth/users`, `/doctors/pending`, `/admin/*`, `/analyses`, `/reports`, `/appointments/{id}/notes` lacked FastAPI token & role `Depends(...)` guards. |
| **Security** | Logout & Session Isolation | **Working** *(Fixed)* | Logout now clears `localStorage`/`sessionStorage`, redirects to `/login?logged_out=1`, validates active token via `/auth/me`, and syncs cross-tab logout. |
| **Patient Profile** | Patient Demographics & Medical History | **Working** *(Fixed)* | Stored in `db.json`. Fixed `SettingsPage.tsx` (removed crashing legacy `switchRole` buttons) to show real patient/doctor fields. |
| **Clinician & Admin** | Doctor Review Queue & Consultation Notes | **Partial** | Doctors can document notes and follow-ups (`PUT /appointments/{id}/notes`), but could not view saved lesion heatmaps/details via `/analysis/:id`, and `DoctorDashboard` showed all clinic appointments without filtering own vs clinic queue. |
| **Clinician & Admin** | Admin Oversight Dashboard | **Working** | Displays patients, active doctors, pending doctor approvals tab with Approve/Reject actions, and all appointments. |
| **Image Acquisition** | Desktop & Mobile Upload | **Partial** | Supports file picker & drag-and-drop on desktop/mobile, but lacks a dedicated mobile camera capture trigger (`capture="environment"`) and two-step quality feedback prior to submission. |
| **CV Pipeline** | Image Quality Assessment & Preprocessing | **Working** | Genuine OpenCV Laplacian blur variance, brightness mean, contrast std (`quality_check.py`), and 224×224 RGB normalization (`preprocessing.py`). |
| **CV Pipeline** | Lesion Detection & ABCD Morphology | **Working** | Genuine OpenCV bilateral filter + Otsu segmentation + closing + contour extraction calculating Asymmetry, Border irregularity, Color variegation, and Diameter (`ai_engine.py`). |
| **AI Models** | Trained CNN / Vision Transformer / Ensemble Models | **Missing** | **Not present.** `torch`/`torchvision`/`timm`/`tensorflow` are not installed; no `.pth`/`.h5`/`.onnx` weight files exist in `backend/models/`. `ai_engine.py` `if has_weights:` was a stub returning static values. |
| **AI Models** | Model Comparison & Confidence Calibration | **Missing** | Only deterministic OpenCV ABCD morphological scoring exists; no multi-model CNN vs. ViT vs. Ensemble inference comparison exists without trained weights. |
| **Explainability** | Grad-CAM Heatmap Generation & Viewer UI | **Missing / Broken** | No Grad-CAM convolutional hook engine in backend; no `heatmap_base64` or `overlay_base64` fields saved; no side-by-side Original / Heatmap / Overlay viewer UI or download action. |
| **History & Cases** | Prediction History & Side-by-Side Comparison | **Working** *(Fixed)* | `HistoryPage.tsx` loads analyses from backend (`patient_id` fixed for doctors/admins) and supports side-by-side comparison modal. |
| **History & Cases** | Clinical Cases Directory (`/cases`) | **Working** *(Fixed)* | Replaced hardcoded fake `INITIAL_CASES` with real backend analyses for the signed-in patient or clinic roster. |
| **Reports** | Official Downloadable PDF Reports | **Working** *(Needs Heatmap Sync)* | `pdf_generator.py` creates valid `%PDF-1.4` A4 clinical reports via Pillow with embedded lesion preview and ABCD metrics. Needs optional Grad-CAM overlay section when available. |
| **Storage** | Persistent Database & Image Files | **Partial** | Atomic JSON file storage (`backend/app/data/db.json`) protected by `threading.RLock()`. Only 224×224 base64 previews are stored in JSON; raw uploaded files & heatmaps are not written as image artifacts on disk. |
| **Docker** | Dockerfiles, Nginx Reverse Proxy & Compose | **Incomplete (Unverified Live)** | `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`, `.dockerignore`, and `.env.example` are implemented; live `docker compose up --build` could not be verified because Docker Engine daemon is stopped/unavailable. |
| **Documentation** | `documentation/` Suite (17 Docs + Subfolders) | **Needs Correction** | Structural docs exist, but `11-Model-Evaluation-Report.md` and `clinical-evaluation-summary.md` contain unverified ISIC benchmark metrics not produced by code in this repo. |

---

## 2. Specific Bugs Identified During Audit

1. **Missing PyTorch/CNN Implementation + Stubbed `if has_weights:` Branch** (`backend/app/services/ai_engine.py` L121–L129): Hardcodes `"Melanocytic Lesion Analysis (Deep Learning)"` and `0.92` without actually loading a model or inspecting architecture type (CNN vs. Transformer).
2. **Absent Grad-CAM / Attention Explainability Module**: No convolutional forward/backward hook implementation exists to compute class-discriminative localization maps, nor any Vision Transformer attention guard/visualizer.
3. **`AnalysisPage` Stub Ignores `:analysisId`** (`frontend/src/pages/analysis/UploadPage.tsx` L423): Route `/analysis/:analysisId` renders `<UploadPage />` instead of fetching and displaying a saved analysis, its quality metrics, ABCD scores, and Grad-CAM heatmap.
4. **Missing FastAPI Authorization Guards** (`backend/app/api/routes.py`): Protected admin endpoints (`/auth/users`, `/doctors/pending`, `/admin/doctors/{doctor_id}/approval`, `/admin/stats`), patient health data endpoints (`/analyses`, `/reports`, `/reports/{id}/pdf`), and doctor clinical note endpoint (`/appointments/{apt_id}/notes`) lack server-side `Depends(...)` authentication and RBAC enforcement.
5. **Uploaded Images Not Saved to Persistent Disk Storage**: `predict_image_endpoint` only keeps a resized preview inside `db.json` instead of also persisting uploaded scans cleanly in a persistent uploads volume (`backend/app/data/uploads/`).
6. **Overstated Evaluation Metrics in Docs**: `documentation/11-Model-Evaluation-Report.md` and `documentation/reports/clinical-evaluation-summary.md` present synthetic confusion matrices and sensitivity numbers (e.g., 91.2%) rather than actual repository test outputs.
7. **Unused Nested Directory**: A leftover `DermAI-main/DermAI-main/` directory from initial template extraction sits unused alongside the active `frontend/` and `backend/` folders.

---

## 3. Remediation Plan (Executed Step-by-Step Next)

1. **Implement Genuine CNN Grad-CAM & ViT Guard Module (`backend/app/services/gradcam.py` & `ai_engine.py`)**:
   - Build real PyTorch CNN Grad-CAM (`GradCAMExtractor` locating the last `nn.Conv2d` target layer on ResNet/EfficientNet/DenseNet/MobileNet/ConvNeXt/custom CNNs, capturing activations + gradients via hooks for the predicted class `c`, producing ReLU CAM, `COLORMAP_JET` heatmap, and alpha overlay).
   - Detect Vision Transformer (`ViT` / `DeiT` / `Swin`) architectures explicitly: **never apply CNN Grad-CAM blindly**; run Attention Rollout / self-attention extraction if supported, or cleanly mark heatmap unavailable with explanation.
   - Strictly enforce integrity: **If PyTorch or trained model weights (`backend/models/weights.pth`) are unavailable, or generation fails, set `heatmap_available: false` with zero fake/random heatmaps** and explain transparently why Grad-CAM is unavailable.
   - Persist `original_image_base64`, `heatmap_base64`, `overlay_base64`, `heatmap_available`, `heatmap_method`, `heatmap_target_layer`, `heatmap_reason`, and saved file references inside `db.json` analyses and `backend/app/data/uploads/`.
2. **Enforce Server-Side RBAC Across All Protected FastAPI Routes (`backend/app/api/routes.py`)**:
   - Require valid Bearer JWT + role verification (`admin`, `clinician`, `patient` ownership checks) on user directory, doctor approval, admin stats, analyses, reports, PDF download, and doctor notes endpoints.
   - Update frontend `api.ts` so every multipart/fetch request passes `Authorization: Bearer <token>`.
3. **Complete Heatmap & Saved Analysis Viewer UI (`UploadPage.tsx`, `AnalysisPage`, `HistoryPage.tsx`, `DoctorDashboard.tsx`)**:
   - Add **Grad-CAM Heatmap** tab & dedicated side-by-side **Original Image | Grad-CAM Heatmap | Overlay** view with loading state, error alert, download button, and clear "Heatmap Unavailable" diagnostic notice when no CNN weights are loaded.
   - Implement real `AnalysisPage` at `/analysis/:analysisId` fetching `GET /api/v1/analyses/{id}` so both patients and doctors can inspect predictions and heatmaps from History and Doctor Dashboard.
   - Add mobile camera capture input (`capture="environment"`) alongside file upload on `UploadPage.tsx`.
4. **Update `pdf_generator.py` & Correct Documentation**:
   - Embed Grad-CAM overlay alongside lesion thumbnail in clinical PDF reports when available (or note explanation when unavailable).
   - Rewrite `10-Dataset-and-AI-Model-Report.md`, `11-Model-Evaluation-Report.md`, `12-Testing-Report.md`, `clinical-evaluation-summary.md`, and `Final-Project-Report.md` to reflect 100% factual repository architecture and verified test results only.
5. **End-to-End Testing & Final Completion Report (`documentation/FINAL_COMPLETION_REPORT.md`)**:
   - Test all flows with real images, save test logs in `documentation/test-results/`, verify TypeScript/Vite build and backend routes, and report final readiness honestly.
