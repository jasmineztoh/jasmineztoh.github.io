@echo off
chcp 65001 >nul
cd /d "%~dp0"
call npm.cmd run publish:site
set "publishResult=%errorlevel%"
echo.
pause
exit /b %publishResult%
