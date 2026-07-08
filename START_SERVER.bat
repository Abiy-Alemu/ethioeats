@echo off
title EthioEats Express - Server
color 0A

echo.
echo  =====================================================
echo  EthioEats Express -- Starting Server
echo  =====================================================
echo.

:: Kill any existing process on port 8080
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8080" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)
timeout /t 1 /nobreak >nul

:: Get local IP address for sharing
echo  Your LOCAL NETWORK address (share with people on same Wi-Fi):
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
    set ip=%%a
    setlocal enabledelayedexpansion
    set ip=!ip: =!
    echo  http://!ip!:8080
    endlocal
)

echo.
echo  WEBSITE  : http://localhost:8080
echo  ADMIN    : http://localhost:8080/client.html
echo  ACCOUNT  : http://localhost:8080/customer.html
echo.
echo  For PUBLIC sharing across the internet, run:
echo  ngrok http 8080
echo.
echo  =====================================================
echo  Press Ctrl+C to stop the server
echo  =====================================================
echo.

python server.py

pause
