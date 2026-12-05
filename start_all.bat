@echo off
setlocal

title DermAI - Full Stack Launcher
color 0E

echo ============================================================
echo         DermAI - Skin Disease Detection Platform
echo ============================================================
echo.
echo Launching Backend and Frontend servers...
echo.

:: 1. Launch Backend API directly via cmd
start "DermAI Backend API (Port 8000)" cmd.exe /k "cd /d "%~dp0backend" && "%~dp0backend\venv\Scripts\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

:: 2. Launch Frontend UI directly via cmd
start "DermAI Frontend UI (Port 5173)" cmd.exe /k "cd /d "%~dp0frontend" && node node_modules\vite\bin\vite.js"

:: 3. Wait and Open Web Browser
timeout /t 3 /nobreak >nul
start http://localhost:5173

echo.
echo ============================================================
echo   Both servers launched in dedicated Command Prompt windows!
echo   * Web Application : http://localhost:5173
echo   * Backend Server  : http://localhost:8000
echo ============================================================
pause
