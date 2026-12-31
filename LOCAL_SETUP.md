# Start HRMS locally with Podman

Run each block in PowerShell from the repository root. Install Podman with a Compose provider, Node.js 22 and npm.

## 1. Check the Podman machine

```powershell
podman machine list
# Only if no machine exists
podman machine init
# Only if the machine is stopped
podman machine start
podman info
.\infra\start-infrastructure.bat version
```

## 2. Prepare a new installation (once)

Skip this section if the images, volumes and frontend dependencies already exist. The Podman configuration expects external volumes and locally tagged images.

```powershell
if (!(Test-Path infra/.env)) { Copy-Item infra/.env.example infra/.env }
npm.cmd --prefix frontend install
foreach ($name in 'postgres','redis','kafka','minio') {
    podman volume create --ignore "hrms-enterprise-infra_${name}_data"
}
podman pull docker.io/library/postgres:16-alpine
podman pull docker.io/library/redis:7-alpine
podman pull quay.io/keycloak/keycloak:26.0
$images = @(
    'apache/kafka:3.8.0', 'daprio/daprd:1.14.4', 'hashicorp/vault:1.18',
    'openzipkin/zipkin:3', 'otel/opentelemetry-collector-contrib:0.114.0',
    'rustfs/rustfs:latest', 'amazon/aws-cli:latest'
)
foreach ($image in $images) {
    podman pull "docker.io/$image"
    if ($LASTEXITCODE) { throw "Pull failed for $image" }
    podman tag "docker.io/$image" "localhost/$image"
}
```

## 3. Start infrastructure only

After setup, run this single command from the repository root. It starts a stopped default Podman machine, checks Compose connectivity, waits for PostgreSQL and Redis, starts the remaining infrastructure and shows status.

```powershell
.\infra\start-infrastructure.bat
```

## 4. Start the full stack

Choose one command. Both start infrastructure, backend services, Dapr and the frontend.

```powershell
# First build, after the Podman profile change, or after code changes
.\backend\start-all.bat --build

# Daily startup with existing images
.\backend\start-all.bat
```

## 5. Start applications separately after step 3 (alternative to step 4)

Omit `--build` to reuse existing images.

```powershell
# Backend and Dapr
$services = Get-ChildItem backend -Directory | Where-Object { Test-Path "$($_.FullName)/Containerfile" } | Select-Object -ExpandProperty Name
foreach ($service in $services) {
    .\backend\start-service.bat $service --build
    if ($LASTEXITCODE) { throw "Startup failed for $service" }
}

# Frontend
.\backend\start-service.bat frontend --build
```

## 6. Check status and logs

```powershell
.\infra\start-infrastructure.bat --profile apps ps -a
.\infra\start-infrastructure.bat --profile apps logs --tail 50 api-gateway frontend
```

Open [HRMS](http://localhost:4200). The default gateway port is 8181 and [Keycloak](http://localhost:8180) uses 8180.

## 7. Stop the stack and keep data

```powershell
.\infra\start-infrastructure.bat --profile apps down
```

## 8. Start the local Jira-style story tracker

Plane Community runs as a separate Compose project. Follow the [Plane Podman setup](infra/plane/README.md); it uses port `3100` and does not join or change the HRMS network.

## Windows API pipe troubleshooting

If `podman info` succeeds but Compose cannot find `podman-machine-default`, check for a forwarding error on machine startup. The external Compose provider message alone is informational.

Only restart the machine when you can interrupt all its workloads. If startup reports a failed `win-sshproxy.exe`, stop the machine and rename the leftover socket if present. These commands apply to the default Windows machine.

```powershell
podman machine stop podman-machine-default
if ($LASTEXITCODE -ne 0) { throw "Machine did not stop" }
$socket = Join-Path $env:TEMP "podman\podman-machine-default-api.sock"
if (Test-Path -LiteralPath $socket) {
    Rename-Item -LiteralPath $socket -NewName ("podman-machine-default-api.sock.stale-" + [guid]::NewGuid()) -ErrorAction Stop
}
podman machine start podman-machine-default
.\infra\start-infrastructure.bat
```
