@echo off
call "%~dp0..\..\infra\start-service.bat" recruitment-service
exit /b %errorlevel%
