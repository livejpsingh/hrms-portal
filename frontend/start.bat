@echo off
setlocal
pushd "%~dp0"
if errorlevel 1 exit /b 1

where npm >nul 2>nul
if errorlevel 1 (
    echo npm was not found. Install Node.js and try again.
    popd
    exit /b 1
)

if not exist "node_modules" (
    echo Installing frontend dependencies...
    call npm install
    if errorlevel 1 (
        popd
        exit /b 1
    )
)

call npm start
set "npm_exit=%errorlevel%"
popd
exit /b %npm_exit%
