@echo off
setlocal
if "%~1"=="" goto usage
if not "%~3"=="" goto usage
set "HRMS_TARGET=%~1"
set HRMS_TARGET | findstr /r /x "HRMS_TARGET=[a-z][a-z0-9-]*" >nul || goto usage
if "%~2"=="" goto start
if /i not "%~2"=="--build" if /i not "%~2"=="--build-only" goto usage
if /i "%~1"=="frontend" (
    call "%~dp0..\frontend\build-podman.bat" || exit /b 1
) else (
    if not exist "%~dp0%HRMS_TARGET%\Containerfile" goto usage
    podman build -t "localhost/hrms-enterprise-infra-%HRMS_TARGET%:latest" -f "%~dp0%HRMS_TARGET%\Containerfile" "%~dp0." || exit /b 1
)
if /i "%~2"=="--build-only" exit /b 0

:start
set "pair="
findstr /x /l /c:"  %~1-dapr:" "%~dp0..\infra\compose.yaml" >nul
if not errorlevel 1 set "pair=%~1-dapr"
rem Podman cannot replace an application while a sidecar shares its network.
if /i "%~2"=="--build" if defined pair (
    call "%~dp0..\infra\start-infrastructure.bat" --profile apps rm -sf "%pair%" || exit /b 1
)
call "%~dp0..\infra\start-infrastructure.bat" --profile apps up -d --no-build "%~1" %pair% || exit /b 1
call "%~dp0..\infra\start-infrastructure.bat" --profile apps ps "%~1" %pair%
exit /b %errorlevel%
:usage
echo Usage: start-service.bat service-name [--build or --build-only]
exit /b 2
