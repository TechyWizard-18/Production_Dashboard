@echo off
REM SAP Dashboard Launcher Batch File
REM This file starts the dashboard application

setlocal enabledelayedexpansion

echo.
echo ╔══════════════════════════════════════════════════════════╗
echo ║  SAP B1 Production Orders Dashboard                      ║
echo ║  Starting server...                                      ║
echo ╚══════════════════════════════════════════════════════════╝
echo.

REM Check if .env exists
if not exist ".env" (
    echo WARNING: .env file not found!
    echo.
    echo Please create a .env file with your database credentials:
    echo ────────────────────────────────────────────────────────
    echo.
    echo DB_HOST=your_server_ip_or_name
    echo DB_PORT=1433
    echo DB_NAME=your_database_name
    echo DB_USER=your_username
    echo DB_PASSWORD=your_password
    echo PORT=3000
    echo.
    echo ────────────────────────────────────────────────────────
    echo.
    pause
    exit /b 1
)

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)

REM Start the server
echo ✅ Starting SAP Dashboard Server...
echo.
echo 🌐 Dashboard will be available at: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.

node server.js

pause

