@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale Node.js 22 ou superior. & pause & exit /b 1)
where ffmpeg >nul 2>nul || (echo Instale FFmpeg e adicione ao PATH. & pause & exit /b 1)
where ffprobe >nul 2>nul || (echo FFprobe nao encontrado. & pause & exit /b 1)
where git >nul 2>nul || (echo Instale Git: winget install Git.Git & pause & exit /b 1)
call npm install
if errorlevel 1 (pause & exit /b 1)
start "" http://127.0.0.1:3030
npm start
pause
