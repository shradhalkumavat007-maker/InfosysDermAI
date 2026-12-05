# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 05: System Architecture

---

### 1. High-Level Architectural Design

DermAI is architected as a modern, decoupled **Single Page Application (SPA)** client communicating asynchronously with a **High-Performance Asynchronous Server Gateway (ASGI)** backend over a secured RESTful API.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT BROWSER LAYER                           │
│  React 18 · TypeScript 5 · Vite 7 · Tailwind CSS · React Router DOM         │
│                                                                             │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────────────────┐  │
│  │ Patient Portal   │  │ Doctor Portal    │  │ Admin Oversight Portal    │  │
│  │ - Registration   │  │ - Queued Scans   │  │ - Doctor Approvals Queue  │  │
│  │ - Photo Upload   │  │ - Clinical Notes │  │ - Patient Directory       │  │
│  │ - Appointments   │  │ - Follow-Up      │  │ - System Telemetry        │  │
│  │ - PDF Downloads  │  │ - Consultations  │  │ - HIPAA Audit Controls    │  │
│  └────────┬─────────┘  └────────┬─────────┘  └─────────────┬─────────────┘  │
└───────────┼─────────────────────┼──────────────────────────┼────────────────┘
            │                     │                          │
            ▼                     ▼                          ▼
      HTTPS / JSON          HTTPS / JSON               HTTPS / JSON
            │                     │                          │
┌───────────┴─────────────────────┴──────────────────────────┴────────────────┐
│                           API GATEWAY & REVERSE PROXY                       │
│                        Nginx (Port 80 / 443 / Docker)                       │
│        - SSL Termination  - Gzip Compression  - SPA Routing Fallback        │
│        - Rate Limiting    - Static Asset Cache                              │
└─────────────────────────────────────┬───────────────────────────────────────┘
                                      │ /api/v1/ Reverse Proxy
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           FASTAPI ASYNCHRONOUS BACKEND                      │
│                    Uvicorn ASGI Engine (Python 3.12, Port 8000)             │
│                                                                             │
│  ┌──────────────────────────────┐    ┌───────────────────────────────────┐  │
│  │ Security & RBAC Engine       │    │ Computer Vision & DL Pipeline     │  │
│  │ - PBKDF2 Password Hashing    │    │ - OpenCV Laplacian Focus Metric   │  │
│  │ - HMAC-SHA256 Token Signer   │    │ - Dynamic Illumination/Contrast   │  │
│  │ - Admin Doctor Approval Gate │    │ - Bilateral Filter Denoising      │  │
│  │ - Password Recovery Tokens   │    │ - Otsu Lesion Segmentation Mask   │  │
│  └──────────────┬───────────────┘    │ - ABCD Morphological Extraction   │  │
│                 │                    │ - ResNet / EfficientNet Inference │  │
│                 │                    └─────────────────┬─────────────────┘  │
│                 ▼                                      ▼                    │
│  ┌──────────────────────────────┐    ┌───────────────────────────────────┐  │
│  │ Tele-Health Management       │    │ PDF Document Generation Engine    │  │
│  │ - Appointment Scheduling     │    │ - Pillow Vector A4 Layout Render  │  │
│  │ - Doctor Clinical Notes      │    │ - High-DPI Lesion Thumbnail Embed │  │
│  │ - Real-time Notifications    │    │ - Clinical Grade Disclaimer Stamp │  │
│  └──────────────┬───────────────┘    └─────────────────┬─────────────────┘  │
└─────────────────┼──────────────────────────────────────┼────────────────────┘
                  │                                      │
                  ▼                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            DATA PERSISTENCE LAYER                           │
│                 Thread-Safe Atomic Local Storage Vault                      │
│                                                                             │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────────────────┐  │
│  │ Users & Doctors  │  │ Appointments     │  │ Analyses & Reports Vault  │  │
│  │ - Salted Hashes  │  │ - Dates & Slots  │  │ - Image Previews (Base64) │  │
│  │ - Reg Numbers    │  │ - Doctor Notes   │  │ - ABCD Metric Values      │  │
│  │ - Approval Status│  │ - Follow-Up Plan │  │ - PDF Report Catalog      │  │
│  └──────────────────┘  └──────────────────┘  └───────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

### 2. Architectural Layers

#### 2.1 Presentation Layer (Frontend)
- **Framework**: React 18 with TypeScript providing type-safe component design.
- **Styling**: Tailwind CSS implementing clinical color schemes (Teal `#0f766e`, Slate Navy `#0f172a`, Mint `#10b981`, Amber `#f59e0b`).
- **State & Context**: `AuthContext` managing active authenticated user profile, session persistence, and token delivery.
- **Routing**: `react-router-dom` v7 with role-guarded routes (`<ProtectedRoute roles={['clinician']}>`).

#### 2.2 Service & Processing Layer (Backend)
- **FastAPI Framework**: Leveraging Pydantic v2 schemas for high-speed serialization and input validation.
- **Security Engine**: Built-in Python `hashlib` implementing 100,000 iterations of PBKDF2-SHA256, eliminating fragile external C-extension binary build issues while exceeding NIST requirements.
- **OpenCV Engine**: Computes morphological feature sets and verifies focus variance before passing tensors to deep learning inference modules.
- **PDF Generation Engine**: Pure Python canvas rendering that produces standardized A4 PDF documents with embedded dermoscopy images, tables, and verification stamps.

#### 2.3 Persistence Layer
- Atomic JSON file storage with re-entrant thread locking (`threading.RLock`) ensuring zero write-collision corruption.
- Persistent Docker volume mapping (`./backend/app/data:/app/app/data`) preserving patient records, uploaded images, and clinical histories across container restarts.
