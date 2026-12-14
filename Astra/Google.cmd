@echo off
setlocal
cd /d "%~dp0"
set "NODEEXE=node"
where node >nul 2>nul
if errorlevel 1 set "NODEEXE=%LOCALAPPDATA%\pi-node\current\node.exe"
"%NODEEXE%" google-setup.mjs
if errorlevel 1 exit /b 1
call start.cmd
