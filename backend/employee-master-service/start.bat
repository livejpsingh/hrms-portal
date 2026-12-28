@echo off
call "%~dp0..\start-service.bat" employee-master-service
exit /b %errorlevel%
