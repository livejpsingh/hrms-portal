# Podman cutover completed on 15 December 2026

See [local setup](../../LOCAL_SETUP.md) for current commands. The pilot and original plan are historical. Docker Desktop and its WSL data disk were removed without a backup at the owner's request. There is no Docker rollback.

The offline volume helper defaults to a stopped Podman container. For a different source engine, pass its compatible executable via `-SourceCli`. The destination is always a new Podman volume.

## Daily commands

Use a newly opened PowerShell terminal at the repository root. Start the machine only when stopped.

```powershell
podman machine list
podman machine start
.\backend\start-all.bat
.\infra\start-infrastructure.bat --profile apps ps
.\backend\start-service.bat api-gateway
.\backend\start-service.bat api-gateway --build
.\infra\start-infrastructure.bat --profile apps stop
```

Use the build example only after changing source. The full launcher also accepts --build and builds the frontend and all backend images. Ordinary starts use local images. The apps profile now serves the Angular build through Podman Nginx at http://localhost:4200/login. Use Sign in with SSO. After changing frontend source, run .\frontend\build-podman.bat and restart the frontend with .\infra\start-infrastructure.bat --profile apps up -d --no-build --no-deps --force-recreate frontend. The image includes the compiled Angular bundle and Nginx proxy template. Avoid running the separate Angular dev server on the same port. SonarQube is optional and can be stopped to save memory.

```powershell
podman compose -f infra/sonarqube/compose.yaml -f infra/sonarqube/compose.podman.yaml stop
podman compose -f infra/sonarqube/compose.yaml -f infra/sonarqube/compose.podman.yaml up -d
```

Podman 5.8.10 uses a standalone Compose 5.8.1 client at %LOCALAPPDATA%\HRMS\bin\docker-compose.exe via PODMAN_COMPOSE_PROVIDER. Update this client separately. The project wrapper applies both infra/compose.yaml and infra/compose.podman.yaml. Running the base file alone omits the migrated volume settings and Kafka log directory. The override expects this machine's imported image tags and external volumes. A fresh machine needs those images built or imported and the volumes restored or provisioned first. Do not reset this Podman machine without backups.

## Cutover evidence

- 32 HRMS containers plus SonarQube and its database running after uninstall. Bucket initialization exits after setup. All 12 Dapr health endpoints passed. The gateway and SonarQube reported UP. Keycloak discovery returned the expected realm. Unauthenticated IAM requests returned 401 over Dapr and via the gateway.
- Compared PostgreSQL counts across 13 non-template databases before application startup. All 117 database markers and table count lines matched. Redis was empty. The S3 API listed all four buckets. Kafka retained its cluster and directory IDs, with logs now stored on the named volume. Vault dev KV had no keys. SonarQube retained one project.
- Rechecked the single-service launcher after uninstall. It included the gateway and its sidecar. The synthetic pilot containers and volumes were removed.
- No authenticated browser workflow, native full rebuild, host reboot, load comparison or exhaustive data checks were performed. RAM savings are unproven. Splunk was stopped before cutover and its scripts were updated but not run. The old local Kubernetes cluster and unrelated stopped Docker projects were not migrated. The GitHub Actions and Kubernetes launchers were converted to Podman after this cutover.
