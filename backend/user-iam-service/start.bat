@echo off
call "%~dp0..\..\infra\start-service.bat" user-iam-service
exit /b %errorlevel%
