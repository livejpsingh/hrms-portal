@echo off
call "%~dp0..\..\infra\start-service.bat" onboarding-docs-service
exit /b %errorlevel%
