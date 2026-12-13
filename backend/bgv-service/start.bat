@echo off
call "%~dp0..\..\infra\start-service.bat" bgv-service
exit /b %errorlevel%
