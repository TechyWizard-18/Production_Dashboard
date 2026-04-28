# SAP Dashboard - Automated Installer Script (PowerShell)
# Run this script to auto-install and configure the dashboard

param(
    [string]$InstallPath = "C:\SAP-Dashboard",
    [switch]$SkipNodeCheck = $false
)

Write-Host "`n" -ForegroundColor Green
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  SAP Dashboard - Automated Installer                       ║" -ForegroundColor Green
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host "`n"

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")
if (-not $isAdmin) {
    Write-Host "⚠️  This script requires Administrator privileges!" -ForegroundColor Yellow
    Write-Host "Please run PowerShell as Administrator and try again." -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Running with Administrator privileges`n"

# Check Node.js installation
if (-not $SkipNodeCheck) {
    Write-Host "Checking Node.js installation..."
    $nodeCheck = node --version 2>$null

    if (-not $nodeCheck) {
        Write-Host "❌ Node.js not found!" -ForegroundColor Red
        Write-Host "`nPlease install Node.js from: https://nodejs.org/" -ForegroundColor Yellow
        Write-Host "Then run this script again.`n" -ForegroundColor Yellow
        exit 1
    }

    Write-Host "✅ Node.js found: $nodeCheck`n"
}

# Create installation directory
Write-Host "Creating installation directory: $InstallPath"
if (-not (Test-Path $InstallPath)) {
    New-Item -ItemType Directory -Path $InstallPath -Force | Out-Null
    Write-Host "✅ Directory created`n"
} else {
    Write-Host "✅ Directory already exists`n"
}

# Copy project files
Write-Host "Copying project files..."
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Copy-Item "$scriptDir\*" -Destination $InstallPath -Recurse -Force -Exclude "node_modules", ".git"
Write-Host "✅ Files copied`n"

# Change to installation directory
Push-Location $InstallPath

# Install dependencies
Write-Host "Installing Node.js dependencies..."
Write-Host "(This may take 1-2 minutes)...`n"
npm install

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to install dependencies!" -ForegroundColor Red
    exit 1
}

Write-Host "`n✅ Dependencies installed`n"

# Ask for database credentials
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "Database Configuration" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "`nPlease enter your SAP B1 database details:`n"

$dbHost = Read-Host "📍 Database Server (IP or hostname)"
$dbPort = Read-Host "🔌 Database Port (default: 1433)"
$dbPort = if ([string]::IsNullOrWhiteSpace($dbPort)) { "1433" } else { $dbPort }
$dbName = Read-Host "🗄️  Database Name"
$dbUser = Read-Host "👤 Database Username"
$dbPassword = Read-Host "🔐 Database Password" -AsSecureString
$dbPasswordPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToCoTaskMemUnicode($dbPassword))
$appPort = Read-Host "🌐 Application Port (default: 3000)"
$appPort = if ([string]::IsNullOrWhiteSpace($appPort)) { "3000" } else { $appPort }

# Create .env file
$envContent = @"
DB_HOST=$dbHost
DB_PORT=$dbPort
DB_NAME=$dbName
DB_USER=$dbUser
DB_PASSWORD=$dbPasswordPlain
PORT=$appPort
"@

$envContent | Out-File -FilePath "$InstallPath\.env" -Encoding UTF8 -Force
Write-Host "`n✅ Configuration saved to .env`n"

# Create desktop shortcut
Write-Host "Creating desktop shortcut..."
$desktopPath = [Environment]::GetFolderPath("Desktop")
$shortcutPath = "$desktopPath\SAP Dashboard.lnk"

$WshShell = New-Object -ComObject WScript.Shell
$shortcut = $WshShell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = "$InstallPath\start-dashboard.bat"
$shortcut.WorkingDirectory = $InstallPath
$shortcut.Description = "SAP Dashboard - Production Orders"
$shortcut.IconLocation = "cmd.exe,0"
$shortcut.Save()

Write-Host "✅ Desktop shortcut created`n"

# Create start menu shortcut
Write-Host "Creating Start Menu shortcut..."
$startMenuPath = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs"
$smShortcutPath = "$startMenuPath\SAP Dashboard.lnk"

$shortcut = $WshShell.CreateShortcut($smShortcutPath)
$shortcut.TargetPath = "$InstallPath\start-dashboard.bat"
$shortcut.WorkingDirectory = $InstallPath
$shortcut.Description = "SAP Dashboard - Production Orders"
$shortcut.Save()

Write-Host "✅ Start Menu shortcut created`n"

# Summary
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host "✅ Installation Complete!" -ForegroundColor Green
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host "`nConfiguration Summary:" -ForegroundColor Cyan
Write-Host "  📍 Server: $dbHost :$dbPort"
Write-Host "  🗄️  Database: $dbName"
Write-Host "  👤 User: $dbUser"
Write-Host "  🌐 Port: $appPort"
Write-Host "`nInstallation Path: $InstallPath`n"

Write-Host "How to Start:" -ForegroundColor Yellow
Write-Host "  • Double-click 'SAP Dashboard' shortcut on Desktop" -ForegroundColor Yellow
Write-Host "  • Or double-click 'start-dashboard.bat' in: $InstallPath" -ForegroundColor Yellow
Write-Host "  • Or run: npm start`n" -ForegroundColor Yellow

Write-Host "Access the Dashboard:" -ForegroundColor Yellow
Write-Host "  • Open browser and go to: http://localhost:$appPort`n" -ForegroundColor Yellow

Pop-Location

Write-Host "Press any key to close this window..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

