@echo off
call "%~dp0..\start-service.bat" time-attendance-service
exit /b %errorlevel%
