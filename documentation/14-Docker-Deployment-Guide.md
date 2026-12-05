# DermAI: Intelligent Skin Disease Detection & Tele-Dermatology Platform

## Document 14: Docker Deployment Guide

---

### 1. Architecture and Container Topology

DermAI is containerized into two optimized production containers orchestrated by **Docker Compose**:
1. **`dermai-backend`**: Python 3.12-slim container running FastAPI on Uvicorn ASGI server (Port 8000), equipped with OpenCV system libraries (`libgl1`, `libglib2.0-0`), persistent volume mounts, and automated curl healthchecks.
2. **`dermai-frontend`**: Multi-stage Node 20 / Nginx alpine container compiling React TypeScript into static assets and serving them via Nginx (Port 80) with client-side SPA routing fallback and reverse proxy routing to `/api/v1/`.

```
┌────────────────────────────────────────────────────────┐
│                   DOCKER COMPOSE NETWORK               │
│                                                        │
│   ┌────────────────────┐          ┌────────────────┐   │
│   │  dermai-frontend   │          │ dermai-backend │   │
│   │   Nginx (Port 80)  │ ───────> │ FastAPI (8000) │   │
│   └─────────┬──────────┘          └────────┬───────┘   │
│             │                              │           │
└─────────────┼──────────────────────────────┼───────────┘
              │                              │
    Port 80 / 5173 Mapping        Volume: ./backend/app/data
    http://localhost:80           Volume: ./backend/models
```

---

### 2. Step-by-Step Deployment Instructions

#### 2.1 Prerequisites
Ensure the host machine has installed:
- **Docker Engine** (v24.0.0 or higher)
- **Docker Compose** (v2.20.0 or higher)
- Minimum 4 GB RAM and 10 GB free disk space.

#### 2.2 Configure Environment Variables
Copy the template configuration to your live `.env` file:
```bash
cp .env.example .env
```
Edit `.env` to configure your production secrets:
```env
# Security Keys (Change for production!)
SECRET_KEY=generate-a-strong-random-32-byte-secret-key-here
ADMIN_EMAIL=admin@dermai.clinical
ADMIN_INITIAL_PASSWORD=DermAI@Admin2026!Secure
ADMIN_NAME=Clinical Administrator

# Server Config
HOST=0.0.0.0
PORT=8000
DEBUG=False
API_PREFIX=/api/v1
```

#### 2.3 Build and Launch Containers
Execute the standard Docker Compose build and startup command:
```bash
docker compose up -d --build
```

#### 2.4 Verify Container Health Status
Inspect the status and healthchecks of the running containers:
```bash
docker compose ps
```
*Expected Output:*
```
NAME              IMAGE              COMMAND                  SERVICE    CREATED          STATUS                    PORTS
dermai-backend    dermai-backend     "uvicorn app.main:ap…"   backend    30 seconds ago   Up 30 seconds (healthy)   0.0.0.0:8000->8000/tcp
dermai-frontend   dermai-frontend    "/docker-entrypoint.…"   frontend   30 seconds ago   Up 30 seconds (healthy)   0.0.0.0:80->80/tcp, 0.0.0.0:5173->80/tcp
```

---

### 3. Verification & Access URLs

Once running, access the platform services at:
- **Frontend Web Application**: [http://localhost](http://localhost) or [http://localhost:5173](http://localhost:5173)
- **Backend Health Check**: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)
- **Interactive Swagger API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Interactive ReDoc Documentation**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

### 4. Container Management & Troubleshooting Commands

#### 4.1 Viewing Real-Time Logs
```bash
# View all logs
docker compose logs -f

# View backend API logs only
docker compose logs -f backend

# View frontend / Nginx logs only
docker compose logs -f frontend
```

#### 4.2 Stopping and Restarting Services
```bash
# Gracefully stop containers (preserves database and image volumes)
docker compose stop

# Start stopped containers
docker compose start

# Restart specific service
docker compose restart backend
```

#### 4.3 Tear Down & Clean Up
```bash
# Stop and remove containers and networks (preserves persistent data on host)
docker compose down

# Stop and wipe persistent volumes (CAUTION: Destructive reset)
docker compose down -v
```

#### 4.4 Troubleshooting Common Issues

| Issue / Symptom | Root Cause | Solution |
| :--- | :--- | :--- |
| `Port 80 or 8000 already in use` | Another local web server or IIS is occupying the port. | Modify port bindings in `docker-compose.yml` (e.g. `"8080:80"` and `"8001:8000"`). |
| `Backend health check failing` | Container started before system dependencies initialized. | Inspect logs via `docker compose logs backend`. Verify `libgl1` is installed. |
| `Database resets on container restart` | Volume binding omitted. | Ensure `./backend/app/data:/app/app/data` is declared in `docker-compose.yml`. |
| `CORS Error in browser console` | Frontend origin not present in backend allowed origins list. | Add your domain/origin to `ALLOWED_ORIGINS` in `.env` or backend `config.py`. |
