@echo off
call "%~dp0..\start-service.bat" payroll-statutory-service
exit /b %errorlevel%
