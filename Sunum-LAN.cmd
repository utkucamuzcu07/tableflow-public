@echo off
cd /d "%~dp0"
if exist "runtime\node.exe" goto bundled
where node >nul 2>nul
if errorlevel 1 goto missing
node sunum-lan.cjs
goto finished
:bundled
".\runtime\node.exe" sunum-lan.cjs
goto finished
:missing
echo Node.js bulunamadi. Node.js 22 veya ustunu kurun.
:finished
pause
