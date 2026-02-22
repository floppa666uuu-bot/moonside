@echo off
REM Moonside Build Script for Windows
REM Builds all components of the Moonside Messenger

echo ============================================
echo   Moonside Messenger - Build Script
echo ============================================
echo.

setlocal enabledelayedexpansion

:menu
echo Select what to build:
echo 1) Server only
echo 2) Desktop only
echo 3) Mobile APK only
echo 4) All components
echo.
set /p choice="Enter choice (1-4): "

if "%choice%"=="1" goto build_server
if "%choice%"=="2" goto build_desktop
if "%choice%"=="3" goto build_mobile
if "%choice%"=="4" goto build_all
echo Invalid choice
goto :eof

:build_server
echo.
echo [1/3] Building Server...
cd server
if not exist "node_modules" (
    echo Installing server dependencies...
    call npm install
)
echo Server ready!
cd ..
echo.
goto :end

:build_desktop
echo.
echo [2/3] Building Desktop App...
cd desktop
if not exist "node_modules" (
    echo Installing desktop dependencies...
    call npm install
)
echo Building Electron app for Windows...
call npm run build
cd ..
echo Desktop app built: desktop\dist\
echo.
goto :end

:build_mobile
echo.
echo [3/3] Building Mobile APK...
cd mobile
if not exist "node_modules" (
    echo Installing mobile dependencies...
    call npm install
)
echo Building Android APK...
cd android
call gradlew.bat assembleRelease
cd ..\..
echo APK built: mobile\android\app\build\outputs\apk\release\
echo.
goto :end

:build_all
call :build_server
call :build_desktop
call :build_mobile
echo.
echo ============================================
echo   All components built successfully!
echo ============================================
goto :eof

:end
echo Build complete!
pause
