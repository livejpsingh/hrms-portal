@echo off
call "%~dp0..\..\infra\start-service.bat" api-gateway
exit /b %errorlevel%
