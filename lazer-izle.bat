@echo off
chcp 65001 >nul
title Ruida RDC6442G Canli Lazer Izleme (http://localhost:3921)
cd /d "%~dp0"
node scripts\ruida-web-monitor.mjs
if errorlevel 1 (
  echo.
  pause
)
