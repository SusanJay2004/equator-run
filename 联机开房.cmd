@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
where.exe node.exe >nul 2>&1
if errorlevel 1 (
 echo Only the host requires Node.js 22 or newer. For solo play, open index.html.
 pause
 exit /b 1
)
node.exe room.cjs --lan
if errorlevel 1 pause
