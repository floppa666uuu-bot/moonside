# GitHub Release Publisher for Moonside
# Usage: .\publish-release.ps1 -Version "1.0.0" -Token "ghp_xxx"

param(
    [Parameter(Mandatory=$true)]
    [string]$Version,
    
    [Parameter(Mandatory=$true)]
    [string]$Token,
    
    [string]$RepoOwner = "YOUR_USERNAME",
    [string]$RepoName = "moonside"
)

$ErrorActionPreference = "Stop"

$RELEASE_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$RELEASE_DIR = Join-Path $RELEASE_DIR "release"

function Write-Info { Write-Host "[INFO] $args" -ForegroundColor Cyan }
function Write-Success { Write-Host "[SUCCESS] $args" -ForegroundColor Green }
function Write-Error- { Write-Host "[ERROR] $args" -ForegroundColor Red }

# Check release directory
if (!(Test-Path $RELEASE_DIR)) {
    Write-Error- "Release directory not found: $RELEASE_DIR"
    Write-Info "Run .\release.ps1 first to build the release"
    exit 1
}

# Create GitHub release
Write-Info "Creating GitHub release v$Version..."

$headers = @{
    "Authorization" = "token $Token"
    "Accept" = "application/vnd.github.v3+json"
    "User-Agent" = "Moonside-Release-Script"
}

$releaseData = @{
    tag_name = "v$Version"
    name = "Moonside Messenger v$Version"
    body = @"
## 🌙 Moonside Messenger v$Version

### Files
- **Moonside-Setup-$Version.exe** - Windows Installer (recommended)
- **Moonside-Portable-$Version.exe** - Windows Portable (no install)
- **Moonside-$Version.apk** - Android APK
- **server/** - Self-hosted server

### Quick Install
\`\`\`powershell
# Windows Desktop
irm https://raw.githubusercontent.com/$RepoOwner/$RepoName/main/install.ps1 | iex
\`\`\`

### Server Setup
\`\`\`bash
cd server
npm install
cp .env.example .env
npm start
\`\`\`

### Configuration
- Server IP: 176.32.37.47
- Port: 1111
"@
    draft = $false
    prerelease = $false
} | ConvertTo-Json

$createResponse = Invoke-RestMethod -Uri "https://api.github.com/repos/$RepoOwner/$RepoName/releases" `
    -Method POST `
    -Headers $headers `
    -Body $releaseData

$releaseId = $createResponse.id
Write-Success "Release created: $($createResponse.html_url)"

# Upload assets
Write-Info "Uploading assets..."

$files = Get-ChildItem $RELEASE_DIR -File -Include "*.exe","*.apk","*.md","*.txt"

foreach ($file in $files) {
    Write-Info "Uploading $($file.Name)..."
    
    $contentType = switch ($file.Extension) {
        ".exe" { "application/x-msdownload" }
        ".apk" { "application/vnd.android.package-archive" }
        ".md" { "text/markdown" }
        ".txt" { "text/plain" }
        default { "application/octet-stream" }
    }
    
    $uploadUrl = "https://uploads.github.com/repos/$RepoOwner/$RepoName/releases/$releaseId/assets?name=$($file.Name)"
    
    $fileBytes = [System.IO.File]::ReadAllBytes($file.FullName)
    
    Invoke-RestMethod -Uri $uploadUrl `
        -Method POST `
        -Headers $headers `
        -ContentType $contentType `
        -Body $fileBytes
    
    Write-Success "Uploaded $($file.Name)"
}

Write-Host @"

    ╔══════════════════════════════════════════════════════════╗
    ║                                                          ║
    ║              ✓ Release Published!                        ║
    ║                                                          ║
    ║  $($createResponse.html_url)                              ║
    ║                                                          ║
    ╚══════════════════════════════════════════════════════════╝

"@
