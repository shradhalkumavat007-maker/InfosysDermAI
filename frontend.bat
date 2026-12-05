@echo off
start "DermAI Frontend UI (Port 5173)" cmd.exe /k "cd /d "%~dp0frontend" && node node_modules\vite\bin\vite.js"
timeout /t 2 /nobreak >nul
start http://localhost:5173
