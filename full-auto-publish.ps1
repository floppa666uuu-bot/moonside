# Moonside Full Auto-Publisher
# Usage: .\full-auto-publish.ps1 -GitHubUsername "user" -GitHubToken "ghp_xxx"

param(
    [Parameter(Mandatory=$true)]
    [string]$GitHubUsername,
    
    [Parameter(Mandatory=$true)]
    [string]$GitHubToken,
    
    [string]$RepoName = "moonside",
    [string]$Version = "1.0.0"
)

$ErrorActionPreference = "Stop"
$PROJECT_ROOT = $PSScriptRoot

Write-Host "`n   Moonside Auto-Publisher`n   Username: $GitHubUsername`n   Repo: $RepoName`n" -ForegroundColor Cyan

# Check Git
try { git --version | Out-Null } catch { Write-Host "Git not found!"; exit 1 }

# Check Node.js
try { $nodeVer = node --version; Write-Host "Node.js: $nodeVer" -ForegroundColor Green } catch { Write-Host "Node.js not found!"; exit 1 }

Set-Location $PROJECT_ROOT

# Init Git
if (!(Test-Path ".git")) { git init }
git config user.name $GitHubUsername
git config user.email "$GitHubUsername@users.noreply.github.com"

# Create GitHub repo
$headers = @{
    "Authorization" = "token $GitHubToken"
    "Accept" = "application/vnd.github.v3+json"
}

$repoExists = $false
try {
    Invoke-RestMethod -Uri "https://api.github.com/repos/$GitHubUsername/$RepoName" -Headers $headers -UseBasicParsing | Out-Null
    $repoExists = $true
} catch {}

if (!$repoExists) {
    $repoData = @{
        name = $RepoName
        description = "Moonside Messenger - Secure. Private. Self-hosted."
        private = $false
    } | ConvertTo-Json
    Invoke-RestMethod -Uri "https://api.github.com/user/repos" -Method POST -Headers $headers -Body $repoData -UseBasicParsing | Out-Null
    Write-Host "Repo created: https://github.com/$GitHubUsername/$RepoName" -ForegroundColor Green
}

# Copy desktop files
$desktopRelease = Join-Path $PROJECT_ROOT "desktop\release"
if (!(Test-Path $desktopRelease)) { New-Item -ItemType Directory -Path $desktopRelease | Out-Null }
Get-ChildItem $PROJECT_ROOT\desktop -Exclude "node_modules","release" | Copy-Item -Destination $desktopRelease -Recurse -Force

# Try build APK
$apkPath = Join-Path $PROJECT_ROOT "mobile\android\app\build\outputs\apk\release\app-release.apk"
if (Test-Path "$PROJECT_ROOT\mobile\android\gradlew.bat") {
    Write-Host "Building APK..." -ForegroundColor Cyan
    Set-Location "$PROJECT_ROOT\mobile\android"
    .\gradlew.bat assembleRelease --no-daemon 2>&1 | Out-Null
    Set-Location $PROJECT_ROOT
}

# Git push
git add .
git commit -m "Initial release v$Version" -a --allow-empty
git branch -M main 2>$null
git remote remove origin 2>$null
$remoteUrl = "https://" + $GitHubUsername + ":" + $GitHubToken + "@github.com/" + $GitHubUsername + "/" + $RepoName + ".git"
git remote add origin $remoteUrl
git push -u origin main --force
Write-Host "Code pushed to GitHub!" -ForegroundColor Green

# Create Release
$releaseNotes = @"
# Moonside Messenger v$Version

## Install on Windows
irm https://raw.githubusercontent.com/$GitHubUsername/$RepoName/main/install.ps1 | iex

## Download APK
See assets below

## Server
git clone https://github.com/$GitHubUsername/$RepoName.git
cd moonside/server
npm install
npm start
"@

$releaseData = @{
    tag_name = "v$Version"
    name = "Moonside v$Version"
    body = $releaseNotes
} | ConvertTo-Json

$release = Invoke-RestMethod -Uri "https://api.github.com/repos/$GitHubUsername/$RepoName/releases" -Method POST -Headers $headers -Body $releaseData -UseBasicParsing
Write-Host "Release created: $($release.html_url)" -ForegroundColor Green

# Upload APK if exists
if (Test-Path $apkPath) {
    $apkBytes = [System.IO.File]::ReadAllBytes($apkPath)
    $uploadUrl = "https://uploads.github.com/repos/$GitHubUsername/$RepoName/releases/$($release.id)/assets?name=Moonside-$Version.apk"
    $uploadHeaders = @{
        "Authorization" = "token $GitHubToken"
        "Content-Type" = "application/vnd.android.package-archive"
    }
    try {
        Invoke-RestMethod -Uri $uploadUrl -Method POST -Headers $uploadHeaders -Body $apkBytes | Out-Null
        Write-Host "APK uploaded!" -ForegroundColor Green
    } catch { Write-Host "APK upload failed" -ForegroundColor Yellow }
}

# Update install.ps1
$installPath = Join-Path $PROJECT_ROOT "install.ps1"
if (Test-Path $installPath) {
    $content = Get-Content $installPath -Raw
    $content = $content -replace 'YOUR_USERNAME', $GitHubUsername
    $content = $content -replace 'YOUR_REPO', $RepoName
    Set-Content -Path $installPath -Value $content
    git add install.ps1
    git commit -m "Update install.ps1"
    git push
}

Write-Host @"

=== PUBLICATION COMPLETE ===

Repo: https://github.com/$GitHubUsername/$RepoName
Release: $($release.html_url)

Install command:
irm https://raw.githubusercontent.com/$GitHubUsername/$RepoName/main/install.ps1 | iex

"@ -ForegroundColor Green
