@echo off
call "%~dp0..\..\infra\start-service.bat" notification-pdf-service
exit /b %errorlevel%
