@echo off
call "%~dp0..\..\infra\start-service.bat" payroll-statutory-service
exit /b %errorlevel%
