@echo off
setlocal DisableDelayedExpansion
chcp 65001 >nul
cd /d "%~dp0"
set "ER_BROWSER="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "ER_BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined ER_BROWSER if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "ER_BROWSER=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not defined ER_BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "ER_BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined ER_BROWSER if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "ER_BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined ER_BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "ER_BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined ER_BROWSER (
 echo 请安装 Chrome 或 Edge，或直接用浏览器打开离线包的 index.html。
 pause
 exit /b 1
)
if not exist "index.html" (
 echo 找不到 index.html。请把压缩包完整解压后再试。
 pause
 exit /b 1
)
set "ER_ENTRY=%CD%\index.html"
if not exist "assets\singapore.sgmap" goto :ready
where.exe node.exe >nul 2>&1
if errorlevel 1 goto :ready
node.exe room.cjs --prepare
if errorlevel 1 goto :source
set "ER_ENTRY=%CD%\dist\index.html"
:ready
set "ER_FILE=file:///%ER_ENTRY:\=/%"
set "ER_USER=%LocalAppData%\EquatorRun\Dedicated"
if /i "%~1"=="--check" (
 echo "%ER_BROWSER%"
 echo "%ER_FILE%"
 exit /b 0
)
start "" "%ER_BROWSER%" --force-high-performance-gpu --no-first-run --no-default-browser-check --start-maximized --user-data-dir="%ER_USER%" --app="%ER_FILE%"
exit /b 0
:source
echo 此目录是源码，首次生成本地页面需要 Node.js 22 或更高版本。
echo 也可以在 GitHub Releases 下载完整离线包，解压后直接玩。
pause
exit /b 1
