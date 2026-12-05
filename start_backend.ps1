# DermAI - Backend API Launcher (PowerShell)
$Host.UI.RawUI.WindowTitle = "DermAI - Backend API (Port 8000)"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "              DermAI - Backend Server Launcher              " -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

$BackendDir = Join-Path $PSScriptRoot "backend"
Set-Location $BackendDir

$VenvActivate = Join-Path $BackendDir "venv\Scripts\Activate.ps1"
if (Test-Path $VenvActivate) {
    Write-Host "[INFO] Activating virtual environment: backend\venv..." -ForegroundColor Green
    & $VenvActivate
} else {
    Write-Host "[WARNING] venv not found at backend\venv. Using system Python..." -ForegroundColor Yellow
}

Write-Host "[INFO] Backend URL: http://localhost:8000/" -ForegroundColor Green
Write-Host "[INFO] API Docs:    http://localhost:8000/docs" -ForegroundColor Green
Write-Host "[INFO] Health Check: http://localhost:8000/api/v1/health" -ForegroundColor Green
Write-Host ""
Write-Host "Press Ctrl+C to stop the backend server." -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Cyan

python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

