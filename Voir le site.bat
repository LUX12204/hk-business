@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js est necessaire : https://nodejs.org & pause & exit /b 1)
start "" http://localhost:4173
node scripts\serveur.mjs
pause
