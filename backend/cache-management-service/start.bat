@echo off
call "%~dp0..\..\infra\start-service.bat" cache-management-service
exit /b %errorlevel%
