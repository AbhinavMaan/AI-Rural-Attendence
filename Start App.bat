@echo off
title Smart Attendance AI - Server
cd /d C:\Users\LENOVO\Desktop\Alpha
echo Starting Smart Attendance AI...
echo.
echo Server will be available at: http://localhost:3001
echo.
echo Opening browser in 3 seconds...
timeout /t 3 /nobreak >nul
start "" "http://localhost:3001"
node server/src/index.js
pause
