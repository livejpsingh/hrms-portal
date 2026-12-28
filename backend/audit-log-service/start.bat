@echo off
call "%~dp0..\start-service.bat" audit-log-service
exit /b %errorlevel%
