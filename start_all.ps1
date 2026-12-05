# DermAI - Full Stack Launcher (PowerShell)
$Host.UI.RawUI.WindowTitle = "DermAI - Full Stack Launcher"

Write-Host "============================================================" -ForegroundColor Yellow
Write-Host "         DermAI - Skin Disease Detection Platform            " -ForegroundColor Yellow
Write-Host "                Full Stack Launcher (Start All)              " -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host ""

$BackendScript = Join-Path $PSScriptRoot "start_backend.ps1"
$FrontendScript = Join-Path $PSScriptRoot "start_frontend.ps1"

Write-Host "[1/3] Launching Backend API Server (Port 8000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$BackendScript`""

Start-Sleep -Seconds 3

Write-Host "[2/3] Launching Frontend Web UI (Port 5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$FrontendScript`""

Start-Sleep -Seconds 2

Write-Host "[3/3] Opening Browser at http://localhost:5173..." -ForegroundColor Yellow
Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host "                  ALL SERVICES LAUNCHED!                     " -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "  * Web Application :  http://localhost:5173" -ForegroundColor Green
Write-Host "  * Backend API     :  http://localhost:8000" -ForegroundColor Cyan
Write-Host "  * Interactive Docs:  http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host "  * API Health Check:  http://localhost:8000/api/v1/health" -ForegroundColor Cyan
Write-Host ""
Write-Host "Both services are running in separate terminal windows." -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Yellow
