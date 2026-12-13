@echo off
call "%~dp0..\..\infra\start-service.bat" employee-master-service
exit /b %errorlevel%
