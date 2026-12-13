@echo off
setlocal
pushd "%~dp0"
if errorlevel 1 exit /b 1

if "%~1"=="" (
    echo Usage: start-service.bat service-name
    popd
    exit /b 2
)

where docker >nul 2>nul
if errorlevel 1 (
    echo Docker was not found. Install Docker Desktop and try again.
    popd
    exit /b 1
)

docker info >nul 2>nul
if errorlevel 1 (
    echo Docker Desktop is not running. Start it and try again.
    popd
    exit /b 1
)

docker compose --profile apps up -d --build %~1
if errorlevel 1 (
    popd
    exit /b 1
)

docker compose --profile apps ps %~1
set "compose_exit=%errorlevel%"
popd
exit /b %compose_exit%
