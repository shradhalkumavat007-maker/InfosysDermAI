@echo off
setlocal enabledelayedexpansion

title DermAI - Backend API Server (Port 8000)
color 0B

echo ============================================================
echo               DermAI - Backend Server Launcher
echo ============================================================
echo.

cd /d "%~dp0backend"

:: Locate python executable
set "PYTHON_EXE="
if exist "%~dp0backend\venv\Scripts\python.exe" (
    set "PYTHON_EXE=%~dp0backend\venv\Scripts\python.exe"
    echo [INFO] Using dedicated virtual environment Python:
    echo        !PYTHON_EXE!
) else if exist "venv\Scripts\python.exe" (
    set "PYTHON_EXE=venv\Scripts\python.exe"
    echo [INFO] Using venv\Scripts\python.exe
) else (
    where python >nul 2>&1
    if !errorlevel! equ 0 (
        set "PYTHON_EXE=python"
        echo [INFO] Using system python from PATH
    ) else (
        echo [ERROR] No Python installation found!
        echo Please ensure Python is installed or backend\venv exists.
        pause
        exit /b 1
    )
)

echo.
echo [INFO] Checking Python environment...
"!PYTHON_EXE!" -c "import fastapi, uvicorn, cv2, numpy; print(' [SUCCESS] FastAPI, Uvicorn, OpenCV and NumPy verified.')"
if !errorlevel! neq 0 (
    echo.
    echo [WARNING] Some dependencies were missing. Installing requirements...
    "!PYTHON_EXE!" -m pip install -r requirements.txt
)

echo.
echo ============================================================
echo   FASTAPI SERVER STARTING ON:
echo   * http://localhost:8000
echo   * http://127.0.0.1:8000
echo   * Swagger Docs : http://localhost:8000/docs
echo   * Health Check : http://localhost:8000/api/v1/health
echo ============================================================
echo Press Ctrl+C in this window to stop the backend server.
echo.

"!PYTHON_EXE!" -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

if !errorlevel! neq 0 (
    echo.
    echo [ERROR] Backend exited with status code: !errorlevel!
    pause
)
