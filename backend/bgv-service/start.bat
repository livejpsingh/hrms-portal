@echo off
call "%~dp0..\start-service.bat" bgv-service
exit /b %errorlevel%
