@echo off
call "%~dp0..\start-service.bat" notification-pdf-service
exit /b %errorlevel%
