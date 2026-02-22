# 🚀 Быстрая публикация Moonside на GitHub

## Вариант 1: Автоматически (рекомендуется)

### 1. Запустите скрипт публикации:
```powershell
.\auto-publish.ps1
```

### 2. Введите данные когда попросят:
- **GitHub токен** (создайте на https://github.com/settings/tokens/new)
- **Ваш GitHub username**

### 3. Скрипт сделает всё сам:
- ✅ Создаст репозиторий на GitHub
- ✅ Соберёт Desktop приложение (.exe)
- ✅ Соберёт Mobile APK
- ✅ Загрузит код на GitHub
- ✅ Создаст релиз с файлами

---

## Вариант 2: Вручную (по шагам)

### Шаг 1: Создайте репозиторий на GitHub
1. Откройте https://github.com/new
2. Название: `moonside`
3. Нажмите **Create repository**

### Шаг 2: Загрузите код
```powershell
cd C:\Users\user\Desktop\moonside

git init
git add .
git commit -m "🌙 Initial release"
git branch -M main
git remote add origin https://github.com/ВАШ_USERNAME/moonside.git
git push -u origin main
```

### Шаг 3: Соберите приложения

**Desktop:**
```powershell
cd desktop
npm install
npm run build
```
Файл будет: `desktop\release\Moonside-Setup-1.0.0.exe`

**Mobile:**
```powershell
cd mobile
npm install
cd android
gradlew.bat assembleRelease
```
Файл будет: `mobile\android\app\build\outputs\apk\release\app-release.apk`

### Шаг 4: Создайте Release на GitHub
1. Откройте https://github.com/ВАШ_USERNAME/moonside/releases/new
2. Tag version: `v1.0.0`
3. Нажмите **Publish release**
4. Загрузите файлы:
   - `Moonside-Setup-1.0.0.exe`
   - `Moonside-Portable-1.0.0.exe`
   - `Moonside-1.0.0.apk`

---

## После публикации

Обновите `install.ps1` — замените `YOUR_USERNAME` на ваш username.

Теперь пользователи могут установить приложение одной командой:

```powershell
irm https://raw.githubusercontent.com/ВАШ_USERNAME/moonside/main/install.ps1 | iex
```

---

## Создание GitHub токена

1. https://github.com/settings/tokens/new
2. Name: `Moonside Publisher`
3. Выберите: **repo**, **workflow**, **write:packages**
4. Нажмите **Generate token**
5. Скопируйте токен (начинается с `ghp_...`)

---

## Проверка

После публикации проверьте:
- ✅ Код загружен: https://github.com/ВАШ_USERNAME/moonside
- ✅ Release создан: https://github.com/ВАШ_USERNAME/moonside/releases
- ✅ Файлы доступны для скачивания
