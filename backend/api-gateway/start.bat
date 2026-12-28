@echo off
call "%~dp0..\start-service.bat" api-gateway
exit /b %errorlevel%
