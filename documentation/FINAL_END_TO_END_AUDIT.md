# DermAI — Final End-to-End Application Audit Report

**Audit Date:** 2026-12-04
**Active Model:** ResNet18 (`backend/models/weights.pth`) — PAD-UFES-20 6-Class Clinical Dataset (**Research Prototype; No Independent Clinical Validation**)
**Scope:** End-to-end verification across backend FastAPI routes, security/RBAC, active ResNet18 + Grad-CAM (`layer4.1.conv2`), PDF reporting, React + TypeScript frontend integration, responsive layout, database integrity, and deployment configuration.

---

## Executive Summary Matrix

| # | Audited Module | Status | Verification Summary |
| :-: | :--- | :---: | :--- |
| 1 | Patient registration, login and authentication | **PASS** | `test_backend.py` [2,3,8,12], `e2e_audit.py` |
| 2 | Doctor login and dashboard | **PASS** | Pending `403` gate, Admin approval, `DoctorDashboard.tsx` (ID mapping fixed) |
| 3 | Admin dashboard and role-based access control | **PASS** | Server `401/403` RBAC matrix + fixed public pending-doctor & notif guards |
| 4 | Skin image upload and image quality validation | **PASS** | OpenCV blur/brightness/contrast, MIME/corrupt `400`, >10MB `413` on both upload routes |
| 5 | Active ResNet18 prediction API integration | **PASS** | `resnet18` + ImageNet 224×224 (`0.7837 BCC` on `ANL-2026-07651/original.png`) |
| 6 | Real Grad-CAM heatmap generation and visualization | **PASS** | `CNNGradCAM` targeting `layer4.1.conv2` (`available=True`) + 3-panel PNG download |
| 7 | Analysis history and patient records | **PASS** | Patient-scoped `GET /analyses`, `/analysis/:id`, side-by-side compare, cross-patient `403` |
| 8 | PDF report generation and download | **PASS** | Valid A4 `%PDF-` stream (`214,930`–`220,162` B); fixed demographics & ABCD statuses |
| 9 | Doctor appointments and patient notes | **PASS** | Booking, clinician-only notes (`403` for patients), completion & notification trigger |
| 10 | Frontend-backend API integration | **PARTIALLY WORKING** | `tsc` + Vite `1,613`-module build pass; header search bar un-wired & public links behind auth |
| 11 | Database persistence and error handling | **PARTIALLY WORKING** | Thread-safe atomic `db.json` works cleanly; grew to `18.46 MB` due to inline base64 blobs |
| 12 | Security, input validation and privacy | **PARTIALLY WORKING** | PBKDF2-SHA256, HMAC tokens & RBAC pass; local dev returns OTP/reset tokens in JSON |
| 13 | Responsive UI on desktop and mobile | **PARTIALLY WORKING** | Mobile drawer, camera capture & responsive Tailwind grids verified; live browser pending |
| 14 | Application startup and deployment configuration | **PARTIALLY WORKING** | Local PS1/BAT launchers match `backend/venv`; `requirements.txt` lacks `torch`/`torchvision` |

---

## Detailed Module-by-Module Findings

### 1. Patient Registration, Login and Authentication — **PASS**
- **Actual Tests Performed:**
  - Verified live via `backend/test_backend.py` (`[2/15]`, `[3/15]`, `[8/15]`, `[12/15]`) and isolated end-to-end suite `e2e_audit.py`.
  - Validated `POST /api/v1/auth/send-verification`, `POST /api/v1/auth/verify-email`, `GET /api/v1/auth/check-email`, `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/forgot-password`, and `POST /api/v1/auth/reset-password`.
  - Confirmed wrong-password `401`, missing/forged Bearer `401`, password mismatch `400`, and email-in-mobile `422`.
- **Evidence:** [routes.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/api/routes.py#L146-L470), [security.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/core/security.py), [RegisterPage.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/auth/RegisterPage.tsx), [LoginPage.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/auth/LoginPage.tsx).
- **Bugs / Gaps:** Local development mode returns `verification_code` and `reset_token` in JSON responses (no SMTP gateway connected).
- **Recommended Fix:** Gate OTP/reset-token response fields behind `DEBUG=false` + external SMTP transport before internet exposure.

### 2. Doctor Login and Dashboard — **PASS**
- **Actual Tests Performed:**
  - Executed doctor application (`POST /api/v1/auth/register-doctor` returning `token=None`, `status=pending_approval`), verified `HTTP 403` on login before approval, Admin approval via `PUT /api/v1/admin/doctors/{id}/approval`, and `HTTP 200` clinician login afterward.
  - Audited [DoctorDashboard.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/dashboard/DoctorDashboard.tsx) queue filtering, status counts, scan inspection table, and consultation notes modal.
- **Evidence:** [DoctorRegisterPage.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/auth/DoctorRegisterPage.tsx), [DoctorDashboard.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/dashboard/DoctorDashboard.tsx#L49-L110).
- **Bugs Found & Fixed:** `"Assigned to Me"` compared `a.doctor_id === user.id`, which failed for seeded default clinician (`usr-doctor-01` vs `DOC-101` in `storage.py`). Fixed in `DoctorDashboard.tsx` by matching linked doctor IDs via `fetchDoctors()` email lookup.
- **Recommended Fix:** None remaining for prototype (`storage.py` existing user IDs preserved).

### 3. Admin Dashboard and Role-Based Access Control (RBAC) — **PASS**
- **Actual Tests Performed:**
  - Verified `HTTP 403` when patient tokens call `/admin/stats`, `/auth/users`, `/doctors/pending`, and `/admin/doctors/{id}/approval` (`test_backend.py [14/15]`, `e2e_audit.py`).
  - Verified `admin@dermai.clinical` login, pending doctor queue retrieval, approval/rejection state sync across `users` and `doctors`, and frontend route protection `<ProtectedRoute roles={['admin']}>`.
- **Evidence:** [routes.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/api/routes.py#L73-L108), [AdminDashboard.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/dashboard/AdminDashboard.tsx), [ProtectedRoute.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/components/ProtectedRoute.tsx).
- **Bugs Found & Fixed:**
  1. `GET /api/v1/doctors/{doctor_id}` exposed unapproved (`pending_approval`/`rejected`) doctor records publicly. Fixed in [routes.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/api/routes.py#L497-L508) to return `404` unless active or requested by Admin.
  2. `PUT /api/v1/notifications/{notif_id}/read` lacked an ownership check. Fixed in [routes.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/api/routes.py#L940-L961) and verified cross-user `403` in `e2e_audit.py`.

### 4. Skin Image Upload and Image Quality Validation — **PASS**
- **Actual Tests Performed:**
  - Validated `POST /api/v1/images/analyze` and `POST /api/v1/images/predict` with real skin image bytes (`ANL-2026-07651/original.png`), corrupt/empty payload (`400`), `.txt` unsupported MIME (`400`), and >10 MB payload (`413`).
  - Audited client validation (`UploadPage.tsx` MIME/size check, drag-and-drop, mobile camera `<input capture="environment">`).
- **Evidence:** [quality_check.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/services/quality_check.py), [preprocessing.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/services/preprocessing.py), [UploadPage.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/analysis/UploadPage.tsx#L70-L88).
- **Bugs Found & Fixed:** `POST /api/v1/images/predict` previously checked `file_size == 0` but omitted the `settings.MAX_FILE_SIZE_BYTES` (`10 MB`) check. Added `HTTP 413` size enforcement matching `/images/analyze` and verified via `e2e_audit.py`.

### 5. Active ResNet18 Prediction API Integration — **PASS**
- **Actual Tests Performed:**
  - Verified checkpoint `backend/models/weights.pth` (`44,796,939` bytes) loads as `resnet18` (`6` PAD-UFES-20 classes, `224×224` BGR→RGB ImageNet tensor) without retraining or touching `test.csv`.
  - Real inference via `/images/predict` on `ANL-2026-07651/original.png` returned `Basal Cell Carcinoma (BCC)` (`confidence: 0.7837`, `risk_level: high`, `is_demonstration: False`, `execution_mode: Trained PyTorch CNN Model Inference (Real Neural Network)`).
- **Evidence:** [ai_engine.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/services/ai_engine.py#L21-L393), [cnn_model.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/services/cnn_model.py), [UploadPage.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/analysis/UploadPage.tsx#L415-L460).
- **Bugs Found & Fixed:** Confidence progress bar in `UploadPage.tsx` styled both `moderate` and `high` risk identically as amber (`bg-amber-500`). Updated `high` risk bar to `bg-red-500` matching its danger badge.
- **Clinical Scope Note:** ResNet18 held-out PAD-UFES-20 test metrics are `66.47%` accuracy / `58.43%` Macro F1; research prototype only, not clinically validated.

### 6. Real Grad-CAM Heatmap Generation and Visualization — **PASS**
- **Actual Tests Performed:**
  - Verified `CNNGradCAM` automatically selects **`layer4.1.conv2`**, computes positive gradients during `/images/predict` and `POST /api/v1/analyses/{id}/heatmap`, saves `heatmap.png` + `overlay.png` artifacts under `uploads/<analysis_id>/`, and passes `test_backend.py [10/15]` + `e2e_audit.py`.
  - Verified Vision Transformer and missing-weights safety guards never fabricate synthetic heatmaps.
- **Evidence:** [gradcam.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/services/gradcam.py#L79-L200), [GradCamViewer.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/components/analysis/GradCamViewer.tsx).
- **Bugs / Gaps:** None identified.

### 7. Analysis History and Patient Records — **PASS**
- **Actual Tests Performed:**
  - Verified `GET /api/v1/analyses`, `GET /api/v1/analyses/{id}`, and cross-patient isolation (`HTTP 403` when Patient B accesses Patient A's analysis).
  - Audited `HistoryPage.tsx` (filtering, heatmap deep-link `/analysis/:analysisId`, side-by-side comparison modal) and `CasesPage.tsx`.
- **Evidence:** [HistoryPage.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/history/HistoryPage.tsx), [CasesPage.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/cases/CasesPage.tsx).
- **Minor Observation:** `/cases/new` (`NewCasePage`) acts as a client-side pre-upload intake form directing users to `/upload` rather than creating an image-less backend case record.

### 8. PDF Report Generation and Download — **PASS**
- **Actual Tests Performed:**
  - Verified `GET /api/v1/reports`, `GET /api/v1/reports/{id}`, and `GET /api/v1/reports/{id}/pdf` generating valid A4 150 DPI PDF output (`214,930` bytes in `test_backend.py [11/15]`, `220,162` bytes in `e2e_audit.py`, starting with `%PDF-`), plus cross-patient `403` guard.
- **Evidence:** [pdf_generator.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/services/pdf_generator.py), [ReportsPage.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/reports/ReportsPage.tsx).
- **Bugs Found & Fixed:**
  1. `predict_image_endpoint` did not pass `patient_age` / `patient_gender` into `save_analysis`, and `pdf_generator.py` defaulted missing values to `"34 Years · Female"` (copying demo patient demographics onto other patients). Fixed both files.
  2. `pdf_generator.py` hardcoded `"Uniform Symmetry"`, `"Regular Margins"`, `"Homogeneous"`, `"Standard (< 6mm)"`, and `"Low ABCD Risk"` regardless of measured ABCD values. Replaced with dynamic thresholds matching `ai_engine.py`.
  3. Fixed `/reports/:reportId` (`ReportsPage.tsx`) to select the requested `:reportId` instead of defaulting to `reports[0]`.
- **Remaining Limitation:** PDF embeds the original scan image and displays Grad-CAM text status (`method (layer4.1.conv2)`), rather than embedding the Grad-CAM overlay PNG thumbnail inside the PDF layout.

### 9. Doctor Appointments and Patient Notes — **PASS**
- **Actual Tests Performed:**
  - Verified `POST /api/v1/appointments`, patient cross-account booking `403`, clinician note updates (`PUT /api/v1/appointments/{id}/notes`), patient role blocked (`403`) from writing notes, and patient notification creation (`test_backend.py [15/15]`, `e2e_audit.py`).
- **Evidence:** [AppointmentsPage.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/appointments/AppointmentsPage.tsx), [DoctorDashboard.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/dashboard/DoctorDashboard.tsx).
- **Minor Gaps:** `book_appointment` does not validate `doctor_id` against active doctors or prevent double-booked time slots; `AppointmentsPage.tsx` uses a fallback phone string `+1 (555) 234-5678` if `user.contact` is unset.

### 10. Frontend-Backend API Integration — **PARTIALLY WORKING**
- **Actual Tests Performed:**
  - Executed `npx tsc --noEmit` (`0` errors) and `npm run build` (`1,613` modules bundled cleanly in `4.37s`) after final edits; verified all API URLs and request/response shapes in [api.ts](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/services/api.ts) against [routes.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/api/routes.py).
- **Bugs / Gaps Identified:**
  1. [TopNavbar.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/components/layout/TopNavbar.tsx#L86-L94) renders a global search `<input type="search">` without `value`, `onChange`, or `onSubmit` handlers.
  2. [LandingPage.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/pages/public/LandingPage.tsx#L83-L88) links to `/disease-info` and `/appointments`, which are wrapped inside `<ProtectedRoute>` in `App.tsx`, redirecting unauthenticated visitors to `/login`.
  3. Live multi-page click-through inside an interactive Chromium session against running `uvicorn` + `vite` was not executed due to sandbox port-binding limits.

### 11. Database Persistence and Error Handling — **PARTIALLY WORKING**
- **Actual Tests Performed:**
  - Audited [storage.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/services/storage.py) (`threading.RLock`, atomic `os.replace` writes) and inspected live `backend/app/data/db.json` (`17` users, `9` doctors, `8` appointments, `24` analyses, `26` reports, `4` cases, `20` notifications).
- **Bugs / Gaps Identified:**
  - **Scalability Bottleneck:** Live `db.json` has grown to **`18,456,715` bytes (`~18.46 MB`)** because full base64 strings (`original` / `preview` / `heatmap` / `overlay`) are persisted inline inside `db.json` alongside disk PNGs in `backend/app/data/uploads/`. Every request calling `load_db()`/`save_db()` synchronously parses and serializes the entire file.
  - **Recommended Fix:** Move image-artifact serving to authenticated file endpoints (`/uploads/...`) and store only relative paths in SQLite/JSON (architectural change — requires explicit user approval).

### 12. Security, Input Validation and Privacy — **PARTIALLY WORKING**
- **Actual Tests Performed:**
  - Verified salted PBKDF2-SHA256 (`100,000` rounds), HMAC-SHA256 signed Bearer tokens, RBAC guards, patient record scoping, MIME/size/decode upload guards, and notification ownership checks.
- **Evidence:** [security.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/core/security.py), [schemas.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/models/schemas.py), [config.py](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/app/core/config.py).
- **Production Hardening Gaps:**
  - Default `SECRET_KEY` and `ADMIN_INITIAL_PASSWORD` fallbacks exist in `config.py` and `docker-compose.yml`.
  - `_init_db_structure` in `storage.py` enforces `settings.ADMIN_INITIAL_PASSWORD` on startup if mismatched.
  - Dev-mode `/auth/send-verification` and `/auth/forgot-password` return `verification_code` and `reset_token` directly in the HTTP response body.

### 13. Responsive UI on Desktop and Mobile — **PARTIALLY WORKING**
- **Actual Tests Performed:**
  - Audited Tailwind classes across [AppLayout.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/components/layout/AppLayout.tsx), [AppSidebar.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/components/layout/AppSidebar.tsx), [GradCamViewer.tsx](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/frontend/src/components/analysis/GradCamViewer.tsx), `UploadPage.tsx`, `DoctorDashboard.tsx`, `AdminDashboard.tsx`, `HistoryPage.tsx`, and built CSS bundle (`dist/assets/index-gHuz4ITy.css`, `45.47 kB`).
- **Confirmed Features:** Responsive `lg:hidden` hamburger drawer, `md:grid-cols-3` / `sm:grid-cols-2 lg:grid-cols-4` grids, `overflow-x-auto` table wrappers, mobile camera capture attribute (`capture="environment"`), and `max-w-7xl` layout container.
- **Gap:** Interactive visual inspection across physical/emulated mobile and desktop viewports remains pending manual verification outside the sandbox.

### 14. Application Startup and Deployment Configuration — **PARTIALLY WORKING**
- **Actual Tests Performed:**
  - Audited `start_all.ps1`, `start_backend.ps1`, `start_frontend.ps1`, `start_backend.bat`, `start_frontend.bat`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`, `.env`, `backend/.env`, and `frontend/.env`.
  - Checked Docker CLI (`Docker version 29.9.2`) and daemon connectivity (`npipe:////./pipe/docker_engine` unavailable; `docker compose` plugin missing on standalone binary).
- **Bugs / Gaps Identified:**
  - **`backend/requirements.txt` omits `torch` and `torchvision`** (local `backend/venv` has `torch 2.15.0+cpu` and `torchvision 0.29.2+cpu`, which are NOT installed inside a fresh `docker build`). Containerized runs via `backend/Dockerfile` would therefore fall back to OpenCV ABCD mode unless PyTorch CPU wheels are added to container build steps.
  - Windows Docker Desktop daemon was offline locally during audit, so `Dockerfile`/`docker-compose.yml` remain statically audited rather than live container-tested.
