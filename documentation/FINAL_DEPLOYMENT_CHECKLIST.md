# DermAI — Final Deployment & Demonstration Checklist

**Last Verified:** 2026-12-04
**Active Model:** ResNet18 ([weights.pth](file:///c:/Users/win11/Downloads/Infosys/DermAI-main/backend/models/weights.pth)) — **Research Prototype Only (Not Clinically Validated)**

---

## 1. Pre-Demonstration Environment Readiness

- [x] **Active Model Verified:** `backend/models/weights.pth` (`44,796,939` bytes) verified as `resnet18`, 6 PAD-UFES-20 classes (`ACK`, `BCC`, `NEV`, `MEL`, `SEK`, `SCC`), `224×224` RGB ImageNet preprocessing.
- [x] **Experiment Preservation:** `backend/models/experiments/efficientnet_b0_reg/` (`65.32%` Acc / `55.66%` Macro F1) and `resnet18_reg/` preserved untouched; baseline ResNet18 (`66.47%` Acc / `58.43%` Macro F1) retained as active model.
- [x] **Grad-CAM Active:** `CNNGradCAM` (`backend/app/services/gradcam.py`) verified targeting `layer4.1.conv2` on real skin upload (`ANL-2026-07651/original.png`).
- [x] **Backend Dependencies (`backend/venv`):** Python virtual environment verified with `fastapi 0.162.0`, `torch 2.15.0+cpu`, `torchvision 0.29.2+cpu`, `cv2 5.0.0`, `PIL 13.0.0`, `pydantic 2.14.3`.
- [x] **Backend Regression & Isolated E2E Suites:** `test_backend.py` (`15/15 PASS`) and `e2e_audit.py` (`ALL_E2E_ISOLATED_AUDIT_CHECKS_PASSED`) executed cleanly after final code fixes.
- [x] **Frontend Build:** `npx tsc --noEmit` (`0` errors) and `npm run build` (`1,613` modules bundled to `frontend/dist/`) succeeded after final frontend edits.
- [x] **Persistent Data Preserved:** `backend/app/data/db.json` (`18,456,715` bytes, `17` users, `9` doctors, `8` appointments, `24` analyses, `26` reports) and upload artifacts intact.

---

## 2. Local Demonstration Startup Steps

1. **One-Click Windows Launch (Recommended for Demo):**
   - Run `start_all.bat` or `start_all.ps1` from `DermAI-main/`.
   - Alternatively launch backend and frontend in two terminals:
     ```powershell
     .\start_backend.ps1
     .\start_frontend.ps1
     ```
2. **Verify Local Endpoints After Startup:**
   - Frontend Web UI: `http://localhost:5173`
   - Backend Health Check: `http://localhost:8000/api/v1/health` (expected `status: "ok"`)
   - Swagger API Docs: `http://localhost:8000/docs`
3. **Post-Startup Visual Browser Smoke Check (Recommended Before Live Demo):**
   - Verify Desktop (`≥1280px`) and Mobile (`375px` DevTools toggle) layout in Chrome/Edge:
     - Sidebar slide-over drawer opens/closes cleanly on mobile.
     - Register/Login works across Patient, Doctor (Admin approval gate), and Admin (`admin@dermai.clinical`).
     - Upload a lesion photo on `/upload`, verify ResNet18 class/confidence, inspect **Grad-CAM Heatmap** (`layer4.1.conv2`) 3-panel viewer, open `/reports`, and verify PDF download.

---

## 3. Production & Container Deployment Prerequisites (Before Live Hosting)

Do **not** deploy publicly without completing every item below:

- [ ] **Add PyTorch to Docker Image:** Update `backend/requirements.txt` or `backend/Dockerfile` to install CPU `torch==2.15.0` and `torchvision==0.29.2` (`--index-url https://download.pytorch.org/whl/cpu`), otherwise Docker containers will silently fall back to OpenCV ABCD mode without ResNet18/Grad-CAM.
- [ ] **Verify Docker Compose Runtime:** Start Docker Desktop (`docker_engine`) and verify `docker compose up -d --build` + `/api/v1/health` inside container.
- [ ] **Rotate Secrets & Credentials:** Replace default `SECRET_KEY` and `ADMIN_INITIAL_PASSWORD` in `.env` and `docker-compose.yml`; disable `DEBUG=True`.
- [ ] **Remove Dev OTP / Reset-Token Echo & Connect SMTP:** Stop returning `verification_code` and `reset_token` in `/auth/send-verification` and `/auth/forgot-password` JSON responses (`backend/app/api/routes.py`) and configure an authenticated SMTP / transactional email provider.
- [ ] **Tighten CORS & TLS:** Configure HTTPS reverse proxy (Nginx/TLS) and restrict `ALLOWED_ORIGINS` strictly to production frontend domain(s).
- [ ] **Database Refactor for Growth:** Migrate inline base64 image strings out of `backend/app/data/db.json` (currently `18.46 MB`) into object/disk-only URLs + SQLite or PostgreSQL before multi-user production traffic.
- [ ] **Clinical & Regulatory Positioning:** Keep explicit disclaimers active everywhere stating **DermAI is a research/educational decision-support prototype and has NOT completed independent clinical validation**.
