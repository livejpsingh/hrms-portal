@echo off
setlocal
pushd "%~dp0" || exit /b 1
call npm.cmd run build:prod -- --output-path=dist/podman || goto failed
copy /y nginx.podman.conf.template dist\podman\ >nul || goto failed
podman build -t localhost/hrms-enterprise-infra-frontend:latest -f Containerfile.podman dist\podman || goto failed
popd
exit /b 0
:failed
popd
exit /b 1
