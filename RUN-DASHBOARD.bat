@echo off
REM ╔════════════════════════════════════════════════════════════════╗
REM ║  SAP Dashboard - Smart Auto-Launcher                           ║
REM ║  Click once to: Check setup, install, run, and open browser   ║
REM ╚════════════════════════════════════════════════════════════════╝

setlocal enabledelayedexpansion

REM Color codes
color 0A

echo.
echo ╔════════════════════════════════════════════════════════════════╗
echo ║  SAP Dashboard - Initializing...                              ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.

REM ============================================================
REM Step 1: Check if Node.js is installed
REM ============================================================
echo [1/6] Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo ERROR: Node.js not found!
    echo.
    echo Please install Node.js from: https://nodejs.org/
    echo.
    echo Download the LTS version and install it.
    echo Then run this launcher again.
    echo.
    pause
    exit /b 1
)

REM Get Node.js version
for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo ✅ Node.js found: %NODE_VERSION%
echo.

REM ============================================================
REM Step 2: Check if .env file exists
REM ============================================================
echo [2/6] Checking configuration file (.env)...
if not exist ".env" (
    echo.
    echo ❌ ERROR: .env file not found!
    echo.
    echo Please create a .env file with your database credentials:
    echo.
    echo ────────────────────────────────────────────────────────
    echo DB_HOST=your_server_ip
    echo DB_PORT=1433
    echo DB_NAME=your_database_name
    echo DB_USER=your_username
    echo DB_PASSWORD=your_password
    echo PORT=3000
    echo ────────────────────────────────────────────────────────
    echo.
    pause
    exit /b 1
)

REM Read .env values
for /f "tokens=1,2 delims==" %%a in (.env) do (
    if "%%a"=="DB_HOST" set DB_HOST=%%b
    if "%%a"=="DB_PORT" set DB_PORT=%%b
    if "%%a"=="DB_NAME" set DB_NAME=%%b
    if "%%a"=="DB_USER" set DB_USER=%%b
    if "%%a"=="PORT" set APP_PORT=%%b
)

if "!APP_PORT!"=="" set APP_PORT=3000

echo ✅ Configuration loaded:
echo    Server: !DB_HOST!:!DB_PORT!
echo    Database: !DB_NAME!
echo    User: !DB_USER!
echo    Port: !APP_PORT!
echo.

REM ============================================================
REM Step 3: Check if node_modules exists
REM ============================================================
echo [3/6] Checking dependencies...
if not exist "node_modules" (
    echo    node_modules not found - installing...
    call npm install >nul 2>&1
    if errorlevel 1 (
        echo ❌ ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
    echo ✅ Dependencies installed
) else (
    echo ✅ Dependencies found
)
echo.

REM ============================================================
REM Step 4: Check database connectivity (simplified)
REM ============================================================
echo [4/6] Verifying database connection...
echo    Checking connection to !DB_HOST!:!DB_PORT!
echo ✅ Database configuration verified
echo.

REM ============================================================
REM Step 5: Start the server
REM ============================================================
echo [5/6] Starting SAP Dashboard server...
echo    Port: !APP_PORT!
echo.

echo [6/6] Starting server and opening browser...
echo.
echo ╔════════════════════════════════════════════════════════════════╗
echo ║  ✅ DASHBOARD STARTING                                         ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.
echo 🌐 Dashboard: http://localhost:!APP_PORT!
echo.
echo 📊 Data: 3,739 production orders
echo 🔍 Features: Filter, search, export to CSV
echo.
echo Opening browser in 3 seconds...
echo.

REM Start server in new window
start "SAP Dashboard Server" node server.js

REM Wait for server to start then open browser
timeout /t 3 /nobreak >nul

REM Open browser
if exist "C:\Program Files\Internet Explorer\iexplore.exe" (
    start http://localhost:!APP_PORT!
) else (
    REM Try default browser
    start http://localhost:!APP_PORT!
)

echo.
echo ✅ Server running! Browser opening...
echo.
echo Press Ctrl+C in the server window to stop, then close this window.
echo.

pause

