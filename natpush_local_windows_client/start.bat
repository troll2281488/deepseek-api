@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js не найден. Установите Node.js LTS и запустите файл снова.
  pause
  exit /b 1
)
echo Запускаю локальный сервер Natpush...
start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:3210"
node server.js
echo.
echo Сервер остановлен.
pause
