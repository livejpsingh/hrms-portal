> Historical document. Use the [Podman cutover runbook](CUTOVER.md) for current commands. Docker Desktop has been removed.

# Windows pilot results, 15 December 2026

At the time of the pilot the original runtime served HRMS. Four isolated Podman containers were running without published ports. The original README is the pre-pilot plan. These results supersede its initial findings about Podman availability and launcher behavior.

## Daily use from the repository root

Podman is now the default. Run one command as needed in PowerShell.

```powershell
# Existing images, no build
.\backend\start-all.bat
.\backend\start-service.bat api-gateway

# Explicit builds for changed code or first use
.\backend\start-service.bat api-gateway --build
.\backend\start-all.bat --build

# Restart existing containers without applying changes
.\infra\start-infrastructure.bat --profile apps restart api-gateway api-gateway-dapr
```

Start-service includes the matching Dapr sidecar when declared. Normal up can recreate containers and pull missing registry images. Missing local application images require an explicit build. Tested argument routing with a simulated Compose command, including rejection of --build as a service. Checked real Compose rendering and used the wrapper to launch the pilot. Full-stack launcher execution was deferred to preserve the running environment.

## Isolated pilot controls

Use these controls only for the four isolated pilot containers.

```powershell
Push-Location infra
$pilot = @('-p','hrms-pilot','-f','compose.yaml','-f','../migration/podman/pilot.yaml','--profile','apps')
podman compose @pilot ps -a
# Pause to reclaim RAM while keeping pilot volumes
podman compose @pilot stop api-gateway-dapr api-gateway redis postgres
# Resume with the imported local images
podman compose @pilot up -d --no-build --pull never postgres redis api-gateway api-gateway-dapr
Pop-Location
```

## Measurements and checks

- Docker engine-wide builder cleanup removed 638.7 MB older than seven days and another 4.063 GB of unused cache older than 24 hours. Cache decreased from 25.01 to 20.31 GB. Docker still reported 17.31 GB reclaimable. Kept recent cache, 49 images and 30 volumes. Windows free disk recovery was not measured.
- Imported local Docker images via temporary archives. Podman reported 812.5 MB images for four unique IDs, 182.2 MB volumes and 2.34 MB container storage. Docker listed about 1.16 GB for the four tags. Accounting differs across stores. Running both adds disk usage.
- All 11 HRMS databases plus Keycloak initialized. A test row and Redis key survived three PostgreSQL and Redis restarts with unchanged image IDs. Both probes were removed. A temporary client sharing PostgreSQL networking reached Redis by service name.
- Both gateways reported UP and both Dapr health checks passed over localhost. JAR SHA-256 matched. The pilot uses an empty Dapr components directory. Kafka, Vault and cross-service invocation remain unverified.
- Gateway health loop using local wget, four batches of 100 per engine, first discarded. Median batch time divided by 100 was 8.07 ms Docker and 6.65 ms Podman, including wget startup. Redis PING median across three 10,000-request runs was 66.7k/s Docker and 61.7k/s Podman. These are smoke checks under different background loads, not user-facing latency benchmarks.
- Podman stats returned zero memory. Linux PID 1 RSS in KiB for Docker / Podman was 373852 / 434288 gateway, 9568 / 9400 Redis and 26528 / 27576 PostgreSQL. These exclude other processes and VM overhead. No RAM savings established.

## Before expanding

WSL had about 5.3 GiB available after the pilot versus about 7.8 GiB for the original Docker stack. Avoid running two full stacks concurrently. Schedule a maintenance window, preserve Vault state, verify backups and rehearse restores before stopping the original stack. Follow README sections 3–6 for native image builds, authenticated transactions, actual Dapr components, data reconciliation, matched host memory and p95 tests, and rollback. Do not retire Docker until all gates pass.

