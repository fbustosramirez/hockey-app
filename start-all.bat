@echo off
start "SportChi Backend" cmd /k "cd /d "%~dp0backend" && npm run dev"
start "SportChi Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"
