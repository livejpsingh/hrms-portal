@echo off
call "%~dp0..\start-service.bat" user-iam-service
exit /b %errorlevel%
