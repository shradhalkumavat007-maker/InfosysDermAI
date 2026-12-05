# DermAI – Skin Disease Detection Platform

AI-assisted dermatology platform combining a FastAPI backend (OpenCV image quality assessment & deep learning preprocessing) with a modern React + TypeScript + Tailwind CSS frontend.

---

## 🚀 Quick Start (One-Click Launchers)

Double-click or run any of the launcher files in the project root:

| Script | Platform | Description |
|---|---|---|
| **`start_all.bat`** (or `start.bat`) | Windows CMD | **Recommended:** Starts **both** Backend and Frontend in separate windows with one click. |
| **`start_all.ps1`** | Windows PowerShell | PowerShell version that starts both Backend and Frontend simultaneously. |
| **`frontend.bat`** (or `start_frontend.bat`) | Windows CMD | Enters `frontend/` directory, validates dependencies, and launches Vite on `http://localhost:5173`. |
| **`frontend.ps1`** (or `start_frontend.ps1`) | Windows PowerShell | PowerShell launcher for the frontend dev server. |
| **`backend.bat`** (or `start_backend.bat`) | Windows CMD | Activates `backend\venv` and launches the FastAPI API on `http://localhost:8000`. |
| **`backend.ps1`** (or `start_backend.ps1`) | Windows PowerShell | PowerShell launcher for the backend server. |

---

## 🌐 URLs & Service Endpoints

Once started, the following services are available:

- **Frontend Application**: [http://localhost:5173](http://localhost:5173)
- **Backend API Root**: [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc Documentation**: [http://localhost:8000/redoc](http://localhost:8000/redoc)
- **Backend Health Check**: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)
- **Image Quality & Preprocess API**: `POST` [http://localhost:8000/api/v1/images/analyze](http://localhost:8000/api/v1/images/analyze)

---

## 📁 Project Structure

```
DermAI-main/
│
├── frontend/                  # React + Vite + Tailwind Frontend Application
│   ├── src/
│   │   ├── components/        # Layout, UI components & badges
│   │   ├── pages/             # Dashboard, Cases, UploadPage, etc.
│   │   ├── services/api.ts    # Frontend API client connected to backend
│   │   ├── types/             # TypeScript definitions
│   │   └── App.tsx            # Main router
│   ├── .env                   # Frontend environment file
│   ├── .env.example           # Frontend environment template
│   └── package.json           # Frontend dependencies & scripts
│
├── backend/                   # Python FastAPI Backend
│   ├── app/
│   │   ├── api/routes.py      # Health & image analysis endpoints
│   │   ├── core/config.py     # Settings loader with .env support
│   │   ├── models/schemas.py  # Pydantic request/response models
│   │   ├── services/          # OpenCV quality checks & preprocessing
│   │   └── main.py            # FastAPI app entry point
│   ├── venv/                  # Python virtual environment
│   ├── .env                   # Backend environment file
│   ├── .env.example           # Backend environment template
│   └── requirements.txt       # Python dependencies
│
├── start_all.bat              # One-click launcher for both services
├── start_all.ps1              # PowerShell full-stack launcher
├── start_backend.bat          # Launcher for Python FastAPI backend
├── start_frontend.bat         # Launcher for Vite React frontend
├── frontend.bat               # Direct shortcut to start frontend
├── backend.bat                # Direct shortcut to start backend
├── start.bat                  # Direct shortcut to start all
├── .env                       # Root environment file
├── .env.example               # Root environment template
├── package.json               # Root npm package scripts
└── README.md                  # Project documentation
```
