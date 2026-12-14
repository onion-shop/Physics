@echo off
setlocal
cd /d "%~dp0"
set "NODEEXE=node"
where node >nul 2>nul
if errorlevel 1 set "NODEEXE=%LOCALAPPDATA%\pi-node\current\node.exe"
"%NODEEXE%" -e "require('node:sqlite')" >nul 2>nul
if errorlevel 1 (
 echo Please install Node.js 22.13 or newer.
 pause
 exit /b 1
)
set "ASTRA_OPEN=1"
"%NODEEXE%" server.mjs
pause
