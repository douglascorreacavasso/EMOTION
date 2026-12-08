@echo off
setlocal
cd /d "%~dp0"
if exist "%LOCALAPPDATA%\EMOTION\app-1.0.1\EMOTION.exe" (
  start "EMOTION" "%LOCALAPPDATA%\EMOTION\app-1.0.1\EMOTION.exe"
  exit /b 0
)
if exist "%~dp0downloads\INSTALAR_EMOTION.exe" (
  start "EMOTION - Instalacao" "%~dp0downloads\INSTALAR_EMOTION.exe" --launch
  exit /b 0
)
echo Instalador ausente. Extraia o ZIP completo e execute downloads\INSTALAR_EMOTION.exe.
pause
exit /b 1
