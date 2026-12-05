@echo off
setlocal enabledelayedexpansion

title DermAI - Frontend Web Application (Port 5173)
color 0A

cd /d "%~dp0"

if not exist "node_modules\" (
    echo node_modules not detected. Running npm install...
    call npm install
)

call npm run dev
pause

