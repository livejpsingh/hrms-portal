@echo off
call "%~dp0..\start-service.bat" onboarding-docs-service
exit /b %errorlevel%
