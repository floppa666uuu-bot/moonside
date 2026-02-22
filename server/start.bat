@echo off
echo Starting Moonside Server...
echo.

cd /d "%~dp0"

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo Installing dependencies...
    npm install
    if %ERRORLEVEL% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)

REM Create data directory if it doesn't exist
if not exist "data" mkdir data

REM Copy .env.example to .env if .env doesn't exist
if not exist ".env" (
    echo Creating .env file from .env.example...
    copy .env.example .env
    echo.
    echo IMPORTANT: Please edit .env file with your configuration
    echo Then run start.bat again
    pause
    exit /b 0
)

REM Start the server
echo.
echo ========================================
echo   Moonside Server
echo   IP: 176.32.37.47
echo   Port: 1111
echo ========================================
echo.

node src/index.js

pause
