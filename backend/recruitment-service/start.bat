@echo off
call "%~dp0..\start-service.bat" recruitment-service
exit /b %errorlevel%
