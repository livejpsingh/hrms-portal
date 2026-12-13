@echo off
call "%~dp0..\..\infra\start-service.bat" audit-log-service
exit /b %errorlevel%
