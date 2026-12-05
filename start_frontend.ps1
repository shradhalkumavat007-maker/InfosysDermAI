# DermAI - Frontend Web Application Launcher (PowerShell)
$Host.UI.RawUI.WindowTitle = "DermAI - Frontend UI (Port 5173)"

Write-Host "============================================================" -ForegroundColor Green
Write-Host "              DermAI - Frontend Server Launcher             " -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host ""

$FrontendDir = Join-Path $PSScriptRoot "frontend"
if (-not (Test-Path $FrontendDir)) {
    $FrontendDir = Join-Path $PSScriptRoot "DermAI-main"
}

if (-not (Test-Path (Join-Path $FrontendDir "package.json"))) {
    Write-Host "[ERROR] package.json not found in $FrontendDir!" -ForegroundColor Red
    exit 1
}

Set-Location $FrontendDir

if (-not (Test-Path "node_modules")) {
    Write-Host "[INFO] node_modules missing. Running npm install..." -ForegroundColor Yellow
    npm install
}

Write-Host "[INFO] Frontend Web UI: http://localhost:5173/" -ForegroundColor Green
Write-Host "[INFO] Network URL:     http://127.0.0.1:5173/" -ForegroundColor Green
Write-Host ""
Write-Host "Press Ctrl+C to stop the frontend dev server." -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Green

npm run dev
