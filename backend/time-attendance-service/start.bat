@echo off
call "%~dp0..\..\infra\start-service.bat" time-attendance-service
exit /b %errorlevel%
