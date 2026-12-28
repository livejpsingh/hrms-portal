@echo off
setlocal
pushd "%~dp0.."
if errorlevel 1 exit /b 1

where podman >nul 2>nul
if errorlevel 1 (
    echo Podman was not found. Install Podman Desktop and try again.
    popd
    exit /b 1
)

podman info >nul 2>nul
if errorlevel 1 (
    echo Podman Desktop is not running. Start it and try again.
    popd
    exit /b 1
)

where kubectl >nul 2>nul
if errorlevel 1 (
    echo kubectl was not found. Install kubectl and try again.
    popd
    exit /b 1
)

set "KIND_EXPERIMENTAL_PROVIDER=podman"
where kind >nul 2>nul
if errorlevel 1 (
    popd
    exit /b 1
)
kubectl config current-context | findstr /x "kind-hrms" >nul
if errorlevel 1 (
    echo Select the kind-hrms context first.
    popd
    exit /b 1
)
kubectl cluster-info >nul 2>nul
if errorlevel 1 (
    echo Kubernetes cluster is not reachable. Check the local kind cluster and try again.
    popd
    exit /b 1
)

if not defined KAFKA_HOST set "KAFKA_HOST=host.containers.internal"
call "infra\start-infrastructure.bat"
if errorlevel 1 (
    popd
    exit /b 1
)

echo Building frontend image...
podman build -t localhost/hrms-portal/hrms-portal-ui:latest -f frontend/Containerfile frontend
if errorlevel 1 (
    popd
    exit /b 1
)

call :import hrms-portal-ui
if errorlevel 1 (
    popd
    exit /b 1
)

for %%S in (
    api-gateway
    user-iam-service
    cache-management-service
    recruitment-service
    risk-audit-service
    bgv-service
    onboarding-docs-service
    employee-master-service
    payroll-statutory-service
    audit-log-service
    notification-pdf-service
    time-attendance-service
) do (
    echo Building %%S image...
    podman build -t localhost/hrms-portal/%%S:latest -f backend/%%S/Containerfile backend
    if errorlevel 1 (
        popd
        exit /b 1
    )
    call :import %%S
    if errorlevel 1 (
        popd
        exit /b 1
    )
)

echo Applying Kubernetes manifests...
kubectl apply -k k8s/
if errorlevel 1 (
    popd
    exit /b 1
)

kubectl -n hrms-portal get pods
set "k8s_exit=%errorlevel%"

echo.
echo To access locally without an Ingress controller, run in separate terminals:
echo   kubectl -n hrms-portal port-forward svc/hrms-frontend 4200:80
echo   kubectl -n hrms-portal port-forward svc/hrms-api-gateway 8080:8080

popd
exit /b %k8s_exit%

:import
set "archive=%TEMP%\hrms-%~1-%RANDOM%.tar"
podman save -o "%archive%" localhost/hrms-portal/%~1:latest || exit /b 1
kind load image-archive "%archive%" --name hrms
set "result=%errorlevel%"
del /q "%archive%"
exit /b %result%
