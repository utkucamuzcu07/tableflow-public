@echo off
cd /d "%~dp0"
if exist "runtime\node.exe" goto bundled
if exist "%ProgramFiles%\nodejs\node.exe" goto installed
where node >nul 2>nul
if errorlevel 1 goto missing
node server.cjs
goto finished
:bundled
".\runtime\node.exe" server.cjs
goto finished
:installed
"%ProgramFiles%\nodejs\node.exe" server.cjs
goto finished
:missing
echo Node.js bulunamadi. runtime klasorunu kontrol edin.
:finished
pause
