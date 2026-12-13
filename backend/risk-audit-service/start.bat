@echo off
call "%~dp0..\..\infra\start-service.bat" risk-audit-service
exit /b %errorlevel%
