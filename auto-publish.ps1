# Полная автоматическая публикация Moonside на GitHub
# Запустите этот скрипт и следуйте инструкциям

param(
    [string]$GitHubToken,
    [string]$GitHubUsername,
    [string]$RepoName = "moonside",
    [string]$Version = "1.0.0"
)

$ErrorActionPreference = "Stop"

function Write-Info { Write-Host "[INFO] $args" -ForegroundColor Cyan }
function Write-Success { Write-Host "[SUCCESS] $args" -ForegroundColor Green }
function Write-Warning { Write-Host "[WARNING] $args" -ForegroundColor Yellow }
function Write-Error- { Write-Host "[ERROR] $args" -ForegroundColor Red }

# ASCII Banner
Write-Host @"

    ╔══════════════════════════════════════════════════════════╗
    ║                                                          ║
    ║         🌙 Moonside Auto-Publisher                       ║
    ║                                                          ║
    ║    Автоматическая публикация на GitHub                   ║
    ║                                                          ║
    ╚══════════════════════════════════════════════════════════╝

"@

# Шаг 1: Проверка Git
Write-Info "Шаг 1/6: Проверка Git..."
try {
    $gitVersion = git --version 2>&1
    Write-Success "Git найден: $gitVersion"
} catch {
    Write-Error- "Git не найден!"
    Write-Info "Установите Git: https://git-scm.com/download/win"
    pause
    exit 1
}

# Шаг 2: Получение данных
if (!$GitHubToken) {
    Write-Host @"

    ╔══════════════════════════════════════════════════════════╗
    ║  Создание GitHub Token                                   ║
    ╚══════════════════════════════════════════════════════════╝

    1. Откройте: https://github.com/settings/tokens/new
    2. Введите название: Moonside Publisher
    3. Выберите права: repo, workflow, write:packages
    4. Нажмите "Generate token"
    5. Скопируйте токен (начинается с ghp_)

"@
    $GitHubToken = Read-Host "Вставьте GitHub токен"
}

if (!$GitHubUsername) {
    $GitHubUsername = Read-Host "Введите ваш GitHub username"
}

# Сохраняем для будущего
$env:GITHUB_TOKEN = $GitHubToken
$env:GITHUB_USERNAME = $GitHubUsername

# Шаг 3: Инициализация Git репозитория
Write-Info "Шаг 3/6: Инициализация Git репозитория..."

if (!(Test-Path ".git")) {
    git init
    git config user.name $GitHubUsername
    git config user.email "$GitHubUsername@users.noreply.github.com"
    Write-Success "Git репозиторий создан"
}

# Шаг 4: Создание репозитория на GitHub
Write-Info "Шаг 4/6: Создание репозитория на GitHub..."

$headers = @{
    "Authorization" = "token $GitHubToken"
    "Accept" = "application/vnd.github.v3+json"
}

$repoData = @{
    name = $RepoName
    description = "🌙 Secure. Private. Self-hosted Messenger"
    private = $false
    auto_init = $false
} | ConvertTo-Json

try {
    $existingRepo = Invoke-RestMethod -Uri "https://api.github.com/repos/$GitHubUsername/$RepoName" -Headers $headers -UseBasicParsing
    Write-Warning "Репозиторий уже существует: $($existingRepo.html_url)"
    
    $update = Read-Host "Продолжить и обновить существующий? (Y/N)"
    if ($update -ne 'Y' -and $update -ne 'y') {
        exit 0
    }
} catch {
    Write-Info "Создание нового репозитория..."
    Invoke-RestMethod -Uri "https://api.github.com/user/repos" -Method POST -Headers $headers -Body $repoData -UseBasicParsing
    Write-Success "Репозиторий создан: https://github.com/$GitHubUsername/$RepoName"
}

# Шаг 5: Сборка проекта
Write-Info "Шаг 5/6: Сборка проекта..."

# Проверка Node.js
$nodeVersion = node --version 2>&1
Write-Info "Node.js: $nodeVersion"

# Собираем Desktop
Write-Info "Сборка Desktop приложения..."
Set-Location desktop

if (!(Test-Path "node_modules")) {
    Write-Info "Установка зависимостей..."
    npm install
}

Write-Info "Запуск сборки..."
npm run build

Set-Location ..

# Собираем Mobile
Write-Info "Сборка Mobile APK..."
Set-Location mobile

if (!(Test-Path "node_modules")) {
    Write-Info "Установка зависимостей..."
    npm install
}

Set-Location android
if (Test-Path "gradlew.bat") {
    .\gradlew.bat assembleRelease
} else {
    Write-Warning "gradlew.bat не найден, пропускаем APK"
}
Set-Location ..\..

Write-Success "Сборка завершена!"

# Шаг 6: Публикация
Write-Info "Шаг 6/6: Публикация на GitHub..."

# Добавляем все файлы
git add .
git commit -m "🌙 Initial release v$Version" -a

# Создаём remote
git remote remove origin 2>$null
git remote add origin "https://$GitHubUsername:$GitHubToken@github.com/$GitHubUsername/$RepoName.git"

# Пушим
Write-Info "Загрузка файлов на GitHub..."
git branch -M main
git push -u origin main --force

Write-Success "Код загружен на GitHub!"

# Создаём релиз
Write-Info "Создание GitHub Release..."

$releaseDir = "release"
if (!(Test-Path $releaseDir)) {
    New-Item -ItemType Directory -Path $releaseDir | Out-Null
}

# Копируем файлы в release
$desktopRelease = "desktop\release"
if (Test-Path $desktopRelease) {
    Get-ChildItem $desktopRelease -Filter "*.exe" | Copy-Item -Destination $releaseDir
}

$mobileApk = "mobile\android\app\build\outputs\apk\release\app-release.apk"
if (Test-Path $mobileApk) {
    Copy-Item $mobileApk -Destination "$releaseDir\Moonside-$Version.apk"
}

# Создаём release notes
$releaseNotes = @"
# 🌙 Moonside Messenger v$Version

## Установка

### Windows (одна команда)
\`\`\`powershell
irm https://raw.githubusercontent.com/$GitHubUsername/$RepoName/main/install.ps1 | iex
\`\`\`

### Android
Скачайте и установите \`Moonside-$Version.apk\`

### Server
\`\`\`bash
git clone https://github.com/$GitHubUsername/$RepoName.git
cd moonside/server
npm install
cp .env.example .env
# Отредактируйте .env
npm start
\`\`\`

## Файлы релиза
- **Moonside-Setup-$Version.exe** — установщик Windows
- **Moonside-Portable-$Version.exe** — портативная версия
- **Moonside-$Version.apk** — Android APK
"@

$releaseData = @{
    tag_name = "v$Version"
    name = "Moonside v$Version"
    body = $releaseNotes
    draft = $false
    prerelease = $false
} | ConvertTo-Json

$release = Invoke-RestMethod -Uri "https://api.github.com/repos/$GitHubUsername/$RepoName/releases" `
    -Method POST -Headers $headers -Body $releaseData -UseBasicParsing

$releaseId = $release.id
Write-Success "Release создан: $($release.html_url)"

# Загружаем файлы
Write-Info "Загрузка файлов релиза..."

$uploadHeaders = @{
    "Authorization" = "token $GitHubToken"
    "Content-Type" = "application/octet-stream"
}

Get-ChildItem $releaseDir -File -Include "*.exe","*.apk" | ForEach-Object {
    Write-Info "Загрузка $($_.Name)..."
    $fileBytes = [System.IO.File]::ReadAllBytes($_.FullName)
    $uploadUrl = "https://uploads.github.com/repos/$GitHubUsername/$RepoName/releases/$releaseId/assets?name=$($_.Name)"
    Invoke-RestMethod -Uri $uploadUrl -Method POST -Headers $uploadHeaders -Body $fileBytes
    Write-Success "Загружено $($_.Name)"
}

# Финальное сообщение
Write-Host @"

    ╔══════════════════════════════════════════════════════════╗
    ║                                                          ║
    ║              ✓ Публикация завершена!                     ║
    ║                                                          ║
    ╚══════════════════════════════════════════════════════════╝

    Репозиторий: https://github.com/$GitHubUsername/$RepoName
    Release: $($release.html_url)

    Установка одной командой:
    irm https://raw.githubusercontent.com/$GitHubUsername/$RepoName/main/install.ps1 | iex

"@
