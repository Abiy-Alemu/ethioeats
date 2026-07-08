@echo off
title EthioEats Express v2 - FastAPI Server
color 0A
echo.
echo  =============================================
echo  EthioEats Express v2 - FastAPI + Tailwind
echo  =============================================
echo.

:: Kill anything on port 8000
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)
timeout /t 1 /nobreak >nul

echo  Website :  http://localhost:8000
echo  Admin   :  http://localhost:8000/admin
echo  Account :  http://localhost:8000/account
echo  API Docs:  http://localhost:8000/docs
echo.
echo  Sharing on local network:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
    set ip=%%a
    setlocal enabledelayedexpansion
    set ip=!ip: =!
    echo  http://!ip!:8000
    endlocal
)
echo.
echo  =============================================

cd /d "%~dp0backend"
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
