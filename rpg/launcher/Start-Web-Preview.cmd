@echo off
where node >nul 2>nul || (echo Install Node.js to run the web preview, then try again. & pause & exit /b 1)
node "%~dp0serve-web-preview.mjs"
pause
