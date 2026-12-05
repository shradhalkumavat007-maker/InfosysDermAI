@echo off
setlocal enabledelayedexpansion

title DermAI - Frontend Web Application (Port 5173)
color 0A

echo ============================================================
echo               DermAI - Frontend Server Launcher
echo ============================================================
echo.

:: Detect frontend directory
set "FE_DIR="
if exist "%~dp0frontend\package.json" set "FE_DIR=%~dp0frontend"
if not defined FE_DIR if exist "%~dp0DermAI-main\package.json" set "FE_DIR=%~dp0DermAI-main"

if not defined FE_DIR goto :ERR_NO_DIR

cd /d "!FE_DIR!"
echo [INFO] Working Directory : !FE_DIR!

:: Verify Node.js
where node >nul 2>&1
if !errorlevel! neq 0 goto :ERR_NO_NODE

echo [INFO] Node.js Version   :
node --version

:: Install node_modules if missing
if not exist "node_modules\" (
    echo.
    echo [INFO] node_modules not detected. Installing dependencies...
    call npm install
    if !errorlevel! neq 0 goto :ERR_INSTALL_FAIL
)

echo.
echo ============================================================
echo   FRONTEND WEB UI STARTING ON:
echo   * http://localhost:5173/
echo   * http://127.0.0.1:5173/
echo ============================================================
echo Press Ctrl+C in this window to stop the frontend server.
echo.

if exist "node_modules\vite\bin\vite.js" (
    node "node_modules\vite\bin\vite.js"
) else (
    call npx vite
)

if !errorlevel! neq 0 goto :ERR_DEV_FAIL
goto :EOF

:ERR_NO_DIR
echo [ERROR] Frontend directory with package.json was not found!
pause
exit /b 1

:ERR_NO_NODE
echo [ERROR] Node.js is not installed or not in PATH!
echo Please install Node.js from https://nodejs.org and re-run.
pause
exit /b 1

:ERR_INSTALL_FAIL
echo [ERROR] npm install failed.
pause
exit /b 1

:ERR_DEV_FAIL
echo.
echo [ERROR] Frontend server terminated.
pause
exit /b 1
