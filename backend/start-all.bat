@echo off
setlocal
if not "%~2"=="" exit /b 2
set "action=--no-build"
if not "%~1"=="" if /i not "%~1"=="--build" exit /b 2
if /i "%~1"=="--build" (
    call "%~dp0..\frontend\build-podman.bat" || exit /b 1
    for /d %%D in ("%~dp0*") do if exist "%%~fD\Containerfile" (
        call "%~dp0start-service.bat" "%%~nxD" --build-only || exit /b 1
    )
)
call "%~dp0..\infra\start-infrastructure.bat" || exit /b 1
if /i "%~1"=="--build" (
    for /d %%D in ("%~dp0*") do if exist "%%~fD\Containerfile" (
        call "%~dp0..\infra\start-infrastructure.bat" --profile apps rm -sf "%%~nxD-dapr" || exit /b 1
    )
)
call "%~dp0..\infra\start-infrastructure.bat" --profile apps up -d %action% || exit /b 1
call "%~dp0..\infra\start-infrastructure.bat" --profile apps ps
exit /b %errorlevel%
