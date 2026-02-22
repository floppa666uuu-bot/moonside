# Moonside Messenger - One-Click Installer
# Usage: irm https://raw.githubusercontent.com/YOUR_REPO/main/install.ps1 | iex
# 
# This script downloads and installs Moonside Messenger Desktop App
# No manual steps required!

param(
    [switch]$Uninstall,
    [switch]$Portable,
    [string]$Version = "1.0.0"
)

$ErrorActionPreference = "Stop"

# Configuration
$AppName = "Moonside Messenger"
$RepoOwner = "YOUR_USERNAME"
$RepoName = "moonside"
$InstallDir = "$env:LOCALAPPDATA\moonside"
$DesktopShortcut = "$env:USERPROFILE\Desktop\Moonside Messenger.lnk"
$StartMenuShortcut = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Moonside Messenger.lnk"

# Colors
function Write-Info { Write-Host "[INFO] $args" -ForegroundColor Cyan }
function Write-Success { Write-Host "[SUCCESS] $args" -ForegroundColor Green }
function Write-Warning { Write-Host "[WARNING] $args" -ForegroundColor Yellow }
function Write-Error- { Write-Host "[ERROR] $args" -ForegroundColor Red }

# ASCII Banner
function Show-Banner {
    Write-Host @"

    ╔══════════════════════════════════════════════════════════╗
    ║                                                          ║
    ║              🌙 Moonside Installer                       ║
    ║                                                          ║
    ║         Secure. Private. Self-hosted.                    ║
    ║                                                          ║
    ╚══════════════════════════════════════════════════════════╝

"@
}

# Download with progress
function Download-File {
    param([string]$Url, [string]$Output)
    
    Write-Info "Downloading from $Url..."
    
    try {
        $ProgressPreference = 'SilentlyContinue'
        Invoke-WebRequest -Uri $Url -OutFile $Output -UseBasicParsing
        $ProgressPreference = 'Continue'
        Write-Success "Download complete!"
    }
    catch {
        # Fallback to WebClient
        $client = New-Object System.Net.WebClient
        $client.Headers.Add("User-Agent", "PowerShell")
        $client.DownloadFile($Url, $Output)
        Write-Success "Download complete!"
    }
}

# Get latest release from GitHub
function Get-LatestRelease {
    param([string]$Owner, [string]$Repo)
    
    try {
        $apiUrl = "https://api.github.com/repos/$Owner/$Repo/releases/latest"
        $release = Invoke-RestMethod -Uri $apiUrl -UseBasicParsing
        return $release
    }
    catch {
        Write-Warning "Could not fetch latest release from GitHub"
        return $null
    }
}

# Uninstall
if ($Uninstall) {
    Show-Banner
    Write-Info "Uninstalling $AppName..."
    
    # Kill running process
    Get-Process -Name "moonside" -ErrorAction SilentlyContinue | Stop-Process -Force
    
    # Remove shortcuts
    if (Test-Path $DesktopShortcut) { Remove-Item $DesktopShortcut -Force }
    if (Test-Path $StartMenuShortcut) { Remove-Item $StartMenuShortcut -Force }
    
    # Remove installation
    if (Test-Path $InstallDir) {
        Remove-Item $InstallDir -Recurse -Force
    }
    
    Write-Success "$AppName has been uninstalled!"
    exit 0
}

# Main
Show-Banner

Write-Info "Installing $AppName v$Version"
Write-Info "Installation directory: $InstallDir"

# Create install directory
if (!(Test-Path $InstallDir)) {
    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
}

# Try to download from GitHub Releases
$exePath = $null

try {
    $release = Get-LatestRelease -Owner $RepoOwner -Repo $RepoName
    
    if ($release) {
        Write-Info "Found release: $($release.tag_name)"
        
        # Find installer asset
        $installerAsset = $release.assets | Where-Object { 
            $_.name -like "*Setup*.exe" -or $_.name -like "*setup*.exe" 
        } | Select-Object -First 1
        
        if ($installerAsset) {
            $downloadUrl = $installerAsset.browser_download_url
            $exePath = "$InstallDir\Moonside-Setup.exe"
            Download-File -Url $downloadUrl -Output $exePath
        }
    }
}
catch {
    Write-Warning "GitHub download failed, trying fallback..."
}

# Fallback: Direct download from raw URL
if (!$exePath -or !(Test-Path $exePath)) {
    $rawUrl = "https://raw.githubusercontent.com/$RepoOwner/$RepoName/main/release/Moonside-Setup-$Version.exe"
    $exePath = "$InstallDir\Moonside-Setup.exe"
    
    try {
        Download-File -Url $rawUrl -Output $exePath
    }
    catch {
        Write-Warning "Could not download installer from GitHub"
        Write-Info ""
        Write-Info "Please download manually from:"
        Write-Info "https://github.com/$RepoOwner/$RepoName/releases"
        Write-Info ""
        
        # Offer portable mode
        $manual = Read-Host "Continue with manual download instructions? (Y/N)"
        if ($manual -eq 'Y' -or $manual -eq 'y') {
            Write-Host @"

Manual Installation:
1. Download Moonside-Setup.exe from GitHub Releases
2. Run the installer
3. Done!

"@
        }
        exit 1
    }
}

# Run installer
Write-Info "Running installer..."

try {
    $process = Start-Process -FilePath $exePath -ArgumentList "/SILENT", "/NORESTART", "/LOG=$InstallDir\install.log" -Wait -PassThru
    
    if ($process.ExitCode -eq 0 -or $process.ExitCode -eq 3010) {
        Write-Success "Installation successful!"
    }
    else {
        Write-Warning "Installer exited with code: $($process.ExitCode)"
    }
}
catch {
    Write-Warning "Installer failed: $_"
    Write-Info "Trying portable mode..."
    
    # Try portable version
    $portableUrl = "https://raw.githubusercontent.com/$RepoOwner/$RepoName/main/release/Moonside-Portable-$Version.exe"
    $portablePath = "$InstallDir\Moonside-Portable.exe"
    
    try {
        Download-File -Url $portableUrl -Output $portablePath
        Write-Success "Portable version downloaded!"
        
        # Create shortcut
        $WshShell = New-Object -ComObject WScript.Shell
        $shortcut = $WshShell.CreateShortcut($DesktopShortcut)
        $shortcut.TargetPath = $portablePath
        $shortcut.WorkingDirectory = $InstallDir
        $shortcut.Description = $AppName
        $shortcut.Save()
        
        Write-Success "Desktop shortcut created!"
        
        $launch = Read-Host "Launch Moonside now? (Y/N)"
        if ($launch -eq 'Y' -or $launch -eq 'y') {
            Start-Process -FilePath $portablePath
        }
        exit 0
    }
    catch {
        Write-Error- "Installation failed: $_"
        exit 1
    }
}

# Create shortcuts (if installer didn't)
Start-Sleep -Seconds 2

if (!(Test-Path $DesktopShortcut)) {
    Write-Info "Creating shortcuts..."
    
    # Find installed exe
    $installedExe = Get-ChildItem -Path $InstallDir -Filter "*.exe" -Recurse | 
        Where-Object { $_.Name -notlike "uninst*" } | 
        Select-Object -First 1
    
    if ($installedExe) {
        $WshShell = New-Object -ComObject WScript.Shell
        
        # Desktop shortcut
        $shortcut = $WshShell.CreateShortcut($DesktopShortcut)
        $shortcut.TargetPath = $installedExe.FullName
        $shortcut.WorkingDirectory = $installedExe.DirectoryName
        $shortcut.Description = $AppName
        $shortcut.Save()
        
        # Start Menu shortcut
        $startMenuDir = Split-Path $StartMenuShortcut -Parent
        if (!(Test-Path $startMenuDir)) {
            New-Item -ItemType Directory -Path $startMenuDir -Force | Out-Null
        }
        
        $shortcut2 = $WshShell.CreateShortcut($StartMenuShortcut)
        $shortcut2.TargetPath = $installedExe.FullName
        $shortcut2.WorkingDirectory = $installedExe.DirectoryName
        $shortcut2.Description = $AppName
        $shortcut2.Save()
        
        Write-Success "Shortcuts created!"
    }
}

# Final message
Write-Host @"

    ╔══════════════════════════════════════════════════════════╗
    ║                                                          ║
    ║              ✓ Installation Complete!                    ║
    ║                                                          ║
    ║  Launch Moonside Messenger from:                         ║
    ║  • Desktop shortcut                                      ║
    ║  • Start Menu → Moonside Messenger                       ║
    ║                                                          ║
    ║  Server: 176.32.37.47:1111                               ║
    ║                                                          ║
    ╚══════════════════════════════════════════════════════════╝

"@

# Launch prompt
$launch = Read-Host "Launch Moonside Messenger now? (Y/N)"
if ($launch -eq 'Y' -or $launch -eq 'y') {
    # Find and launch
    $exe = Get-ChildItem -Path $InstallDir -Filter "*.exe" -Recurse | 
        Where-Object { $_.Name -notlike "uninst*" } | 
        Select-Object -First 1
    
    if ($exe) {
        Start-Process -FilePath $exe.FullName
    }
}
