@echo off
call "%~dp0..\start-service.bat" risk-audit-service
exit /b %errorlevel%
