@echo off
setlocal
pushd "%~dp0"
if errorlevel 1 exit /b 1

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

docker compose up -d --wait postgres redis
if errorlevel 1 (
    popd
    exit /b 1
)

docker compose up -d kafka keycloak vault minio zipkin otel-collector minio-init
if errorlevel 1 (
    popd
    exit /b 1
)

docker compose ps
set "compose_exit=%errorlevel%"
popd
exit /b %compose_exit%
