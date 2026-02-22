# 🌙 Moonside Messenger - Quick Build Guide

## Быстрая сборка (Windows)

### 1. Собрать всё одной командой:
```powershell
.\release.ps1 -Version "1.0.0"
```

После сборки в папке `release/` появятся:
- `Moonside-Setup-1.0.0.exe` — установщик
- `Moonside-Portable-1.0.0.exe` — портативная версия
- `Moonside-1.0.0.apk` — Android APK
- `server/` — файлы сервера

### 2. Опубликовать на GitHub (опционально):
```powershell
.\publish-release.ps1 -Version "1.0.0" -Token "ghp_xxx"
```

### 3. Установить одной командой:
```powershell
irm https://raw.githubusercontent.com/YOUR_REPO/main/install.ps1 | iex
```

---

## Покомпонентная сборка

### Сервер
```bash
cd server
npm install
npm start
```

### Desktop приложение
```bash
cd desktop
npm install
npm run build
# Файл: desktop/release/Moonside-Setup-1.0.0.exe
```

### Mobile APK
```bash
cd mobile
npm install
cd android
gradlew assembleRelease
# Файл: mobile/android/app/build/outputs/apk/release/app-release.apk
```

---

## Что получается после сборки

```
release/
├── Moonside-Setup-1.0.0.exe      # ← Один файл для установки на Windows
├── Moonside-Portable-1.0.0.exe   # ← Портативная версия (без установки)
├── Moonside-1.0.0.apk            # ← Android APK
├── server/                        # ← Файлы сервера
├── RELEASE-1.0.0.md              # ← Release notes
└── SHA256SUMS.txt                # ← Контрольные суммы
```

---

## Docker сборка

```bash
# Сервер в Docker
docker-compose up -d

# Или вручную
docker build -t moonside-server ./server
docker run -p 1111:1111 -v moonside_data:/app/data moonside-server
```

---

## Требования для сборки

| Компонент | Требования |
|-----------|------------|
| Server | Node.js 18+ |
| Desktop | Node.js 18+, npm |
| Mobile | Node.js 18+, Android SDK, Java 17 |

---

## Настройка перед сборкой

1. **Обновите `install.ps1`**:
   - Замените `YOUR_USERNAME` на ваш GitHub username
   - Замените `YOUR_REPO` на имя репозитория

2. **Настройте `.env` для сервера**:
   ```env
   GOOGLE_CLIENT_ID=your-id
   GOOGLE_CLIENT_SECRET=your-secret
   JWT_SECRET=your-secret-key
   ```

3. **Подпишите APK** (для релиза):
   ```properties
   # mobile/android/gradle.properties
   MOONSIDE_UPLOAD_STORE_FILE=release.keystore
   MOONSIDE_UPLOAD_KEY_ALIAS=moonside
   ```

---

## Готовые файлы для распространения

После сборки у вас есть **3 файла** для пользователей:

1. **Windows**: `Moonside-Setup-1.0.0.exe` (~150 MB)
   - Запускаете → устанавливается → готово!

2. **Android**: `Moonside-1.0.0.apk` (~50 MB)
   - Скачиваете → устанавливаете → готово!

3. **Server**: Папка `server/`
   - `npm install` → `npm start` → сервер работает!
