@echo off
cd /d "%~dp0"
start "CampusFound local server" cmd /k py -m http.server 5500
timeout /t 2 /nobreak >nul
start "" http://localhost:5500
