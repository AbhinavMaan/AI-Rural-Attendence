@echo off
title Smart Attendance AI - Next.js Server
cd /d C:\Users\LENOVO\Desktop\Alpha
set PORT=3001
echo Starting Class Attendance System (Next.js)...
echo.
echo Server will be available at: http://localhost:3001
echo.
echo Opening browser in 3 seconds...
timeout /t 3 /nobreak >nul
start "" "http://localhost:3001"
npm start
pause
