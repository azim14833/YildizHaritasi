@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Yıldız Haritası
echo.
echo   Yıldız Haritası başlatılıyor...
echo.
node server.js
if errorlevel 1 (
  echo.
  echo   Sunucu başlatılamadı.
  echo   Node.js kurulu mu? Kontrol: node --version
  echo.
  pause
)
