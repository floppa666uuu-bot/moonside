# Moonside Release Builder
# Собирает все компоненты и создаёт релизные файлы

param(
    [string]$Version = "1.0.0",
    [switch]$Publish
)

$ErrorActionPreference = "Stop"

# Colors
function Write-Info { Write-Host "[INFO] $args" -ForegroundColor Cyan }
function Write-Success { Write-Host "[SUCCESS] $args" -ForegroundColor Green }
function Write-Warning { Write-Host "[WARNING] $args" -ForegroundColor Yellow }
function Write-Error { Write-Host "[ERROR] $args" -ForegroundColor Red }

$PROJECT_ROOT = Split-Path -Parent $MyInvocation.MyCommand.Path
$RELEASE_DIR = Join-Path $PROJECT_ROOT "release"
$DESKTOP_DIR = Join-Path $PROJECT_ROOT "desktop"
$MOBILE_DIR = Join-Path $PROJECT_ROOT "mobile"
$SERVER_DIR = Join-Path $PROJECT_ROOT "server"

Write-Host @"

    ╔══════════════════════════════════════════════════════════╗
    ║                                                          ║
    ║              🌙 Moonside Release Builder                 ║
    ║                                                          ║
    ║              Version: $Version                              ║
    ║                                                          ║
    ╚══════════════════════════════════════════════════════════╝

"@

# Create release directory
if (Test-Path $RELEASE_DIR) {
    Write-Info "Cleaning release directory..."
    Remove-Item $RELEASE_DIR -Recurse -Force
}
New-Item -ItemType Directory -Path $RELEASE_DIR | Out-Null

# ============ BUILD DESKTOP ============
Write-Info "Building Desktop App..."
Push-Location $DESKTOP_DIR

if (!(Test-Path "node_modules")) {
    Write-Info "Installing dependencies..."
    npm install
}

Write-Info "Building Electron app..."
npm run build

if (Test-Path "release\Moonside-Setup-$Version.exe") {
    Copy-Item "release\Moonside-Setup-$Version.exe" -Destination $RELEASE_DIR
    Copy-Item "release\Moonside-Portable-$Version.exe" -Destination $RELEASE_DIR -ErrorAction SilentlyContinue
    Write-Success "Desktop build complete!"
} else {
    Write-Warning "Desktop build may have failed - checking for any exe..."
    Get-ChildItem "release" -Filter "*.exe" | ForEach-Object {
        Copy-Item $_.FullName -Destination $RELEASE_DIR
    }
}

Pop-Location

# ============ BUILD MOBILE ============
Write-Info "Building Mobile APK..."
Push-Location $MOBILE_DIR

if (!(Test-Path "node_modules")) {
    Write-Info "Installing dependencies..."
    npm install
}

Write-Info "Building Android APK..."
Set-Location android

# Check if gradlew exists
if (Test-Path "gradlew.bat") {
    .\gradlew.bat assembleRelease
} else {
    Write-Warning "gradlew.bat not found, skipping APK build"
    Pop-Location
    Pop-Location
    exit 1
}

$APK_OUTPUT = "app\build\outputs\apk\release\app-release.apk"
if (Test-Path $APK_OUTPUT) {
    Copy-Item $APK_OUTPUT -Destination (Join-Path $RELEASE_DIR "Moonside-$Version.apk")
    Write-Success "APK build complete!"
} else {
    Write-Warning "APK not found at expected location"
}

Pop-Location
Pop-Location

# ============ COPY SERVER ============
Write-Info "Preparing Server package..."
$SERVER_RELEASE = Join-Path $RELEASE_DIR "server"
New-Item -ItemType Directory -Path $SERVER_RELEASE | Out-Null

# Copy server files
Get-ChildItem $SERVER_DIR -Exclude "node_modules", "data", "uploads", "release" | 
    Copy-Item -Destination $SERVER_RELEASE -Recurse

# Copy install script
Copy-Item (Join-Path $PROJECT_ROOT "install.ps1") -Destination $RELEASE_DIR

# ============ CREATE RELEASE NOTES ============
Write-Info "Creating release notes..."
$RELEASE_NOTES = @"
# 🌙 Moonside Messenger v$Version

## Release Date
$(Get-Date -Format "yyyy-MM-dd")

## Files

### Desktop (Windows)
- **Moonside-Setup-$Version.exe** - Installer (recommended)
- **Moonside-Portable-$Version.exe** - Portable version (no install)

### Mobile (Android)
- **Moonside-$Version.apk** - Android APK

### Server
- **server/** - Self-hosted server files

## Quick Install

### Desktop
Run the installer: \`Moonside-Setup-$Version.exe\`

Or use PowerShell one-liner:
\`\`\`powershell
irm https://raw.githubusercontent.com/YOUR_REPO/main/install.ps1 | iex
\`\`\`

### Mobile
1. Download \`Moonside-$Version.apk\`
2. Enable "Install from Unknown Sources"
3. Install the APK

### Server
\`\`\`bash
cd server
npm install
cp .env.example .env
# Edit .env with your settings
npm start
\`\`\`

## Server Configuration
- Default IP: 176.32.37.47
- Default Port: 1111

## Changelog
- Initial release
- Full E2E encryption
- Google OAuth authentication
- Voice/Video calls
- Group chats (up to 25 members)
- Channels
"@

$RELEASE_NOTES | Out-File -FilePath (Join-Path $RELEASE_DIR "RELEASE-$Version.md") -Encoding UTF8

# ============ CREATE CHECKSUMS ============
Write-Info "Creating checksums..."
$CHECKSUMS = @()
Get-ChildItem $RELEASE_DIR -File -Filter "*.exe","*.apk" | ForEach-Object {
    $hash = Get-FileHash $_.FullName -Algorithm SHA256
    $CHECKSUMS += "$($hash.Hash)  $($_.Name)"
}
$CHECKSUMS | Out-File -FilePath (Join-Path $RELEASE_DIR "SHA256SUMS.txt") -Encoding UTF8

# ============ SUMMARY ============
Write-Host @"

    ╔══════════════════════════════════════════════════════════╗
    ║                                                          ║
    ║              ✓ Release Build Complete!                   ║
    ║                                                          ║
    ╚══════════════════════════════════════════════════════════╝

Release directory: $RELEASE_DIR

Files created:
"@

Get-ChildItem $RELEASE_DIR | ForEach-Object {
    $size = "{0:N2}" -f ($_.Length / 1MB)
    Write-Host "  • $($_.Name) ($size MB)" -ForegroundColor Green
}

Write-Host @"

To publish:
1. Upload files to GitHub Releases
2. Update install.ps1 with your repo URL
3. Share the download links

"@
