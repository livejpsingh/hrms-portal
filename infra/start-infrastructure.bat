@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not defined PODMAN_COMPOSE_PROVIDER if exist "%LOCALAPPDATA%\HRMS\bin\docker-compose.exe" set "PODMAN_COMPOSE_PROVIDER=%LOCALAPPDATA%\HRMS\bin\docker-compose.exe"
set "PODMAN_COMPOSE_WARNING_LOGS=false"
set "compose=podman compose -f compose.yaml -f compose.podman.yaml"
if not "%~1"=="" goto command

rem Start the existing default machine only when it is stopped.
podman info >nul 2>&1
if errorlevel 1 (
    podman machine inspect --format "{{.State}}" | findstr /ix "stopped" >nul || goto unavailable
    podman machine start || goto failed
)
rem A working CLI alone does not guarantee a working Windows Compose pipe.
%compose% ps -q >nul || goto unavailable

rem Wait for the database and cache before starting dependent services.
%compose% up -d --wait postgres redis || goto failed
%compose% up -d kafka keycloak vault minio zipkin otel-collector minio-init || goto failed
%compose% ps
goto done

:command
%compose% %*
:done
set "result=%errorlevel%"
popd
exit /b %result%

:unavailable
echo Podman Compose is unreachable. Check podman machine list and the Windows API pipe section in LOCAL_SETUP.md. 1>&2
:failed
popd
exit /b 1
