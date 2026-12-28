@echo off
call "%~dp0..\start-service.bat" cache-management-service
exit /b %errorlevel%
