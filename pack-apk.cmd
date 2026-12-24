@echo off
powershell -ExecutionPolicy Bypass -File "%~dp0pack-apk.ps1" %*
exit /b %ERRORLEVEL%
