> Historical document. Use the [Podman cutover runbook](CUTOVER.md) for current commands. Docker Desktop has been removed.

# HRMS migration plan from Docker Desktop to Podman on Windows

> See [current pilot results and launcher commands](PILOT.md) before using this original pre-pilot plan.

Reviewed 15 December 2026 against the current working tree. Scope is local development. Keep Docker available for rollback and leave hosted builds and Kubernetes unchanged during the pilot.

**Recommendation — fix startup first, then pilot Podman.** The Compose workload looks portable enough to test. Require proof of Dapr networking, persistence and Windows memory savings before switching. Docker configuration rendered successfully with both profiles and live Docker usage was sampled read-only. Podman was absent from PATH. No Podman builds, application transactions, restores or restarts were performed.

## 1. What is consuming resources

| Docker measurement | Observed | Interpretation |
|---|---:|---|
| Images across the engine | 49 total, 37 active, 23.28 GB | 1.422 GB reported reclaimable |
| Build cache across the engine | 327 records, 25.01 GB | 21.47 GB reported reclaimable |
| Local volumes across the engine | 30 total, 7.678 GB | Preserve data |
| Main HRMS project | 32 running, about 7.8 GiB | Includes 12 JVMs using 5.36 GiB and 12 Dapr sidecars using about 0.33 GiB |
| Separate SonarQube and database | about 1.97 GiB | Run on demand if unused |

Disk totals include other projects and can share layers. Reclaim estimates do not guarantee equivalent Windows disk recovery. Memory is one sum of container samples after about 56 minutes of uptime. It excludes VM overhead and does not establish peak usage. [Podman on Windows also uses a Linux VM](https://docs.podman.io/en/latest/markdown/podman-machine.1.html). The same JVMs and databases will still need memory. For immediate savings run only the services needed for the feature, including their Dapr peers and downstream dependencies.

## 2. Separate restart from build on either engine

Restart reuses existing containers. Use the project launchers with --build to apply code changes.

The backend Containerfiles share the backend context and copy the source tree before Maven packaging. An unrelated source edit can invalidate multiple builds. Reusing a tag can leave older image IDs behind. Podman can accumulate old layers too.

Run these PowerShell examples from the repository root, choosing **one** operation at a time after entering infra.

```powershell
Set-Location infra
# Existing pair, no code or configuration change
.\start-infrastructure.bat --profile apps restart api-gateway api-gateway-dapr

# Resume stopped containers that already exist
.\start-infrastructure.bat --profile apps start

# Apply Compose changes using local images only
.\start-infrastructure.bat --profile apps up -d --no-build --pull never

# Changed gateway source only, with infrastructure already healthy
..\backend\start-service.bat api-gateway --build
```

Recreate the sidecar with its owner so it joins the current network namespace. Rebuild all affected consumers after shared module changes. In a follow-up, give the launchers explicit build and restart modes, fail clearly for missing images and make builds opt-in. Keep the first-run bootstrap separate. Narrow build inputs only after testing Maven reactor dependencies.

**Verify the cause** by recording the following before and after three plain restarts, then after one explicit source rebuild. Compare unique IDs, dangling IDs and cache bytes separately. Plain restarts should leave image IDs unchanged. If they change, check concurrent builds, pulls and IDE launch tasks.

```powershell
.\start-infrastructure.bat --profile apps images
podman image ls -a --no-trunc --format '{{.ID}}' | Sort-Object -Unique
podman image ls --filter dangling=true
podman system df -v
podman stats --no-stream
```

Inspect unused images separately. Avoid blanket system or volume pruning.

## 3. Prepare a reversible pilot

1. Record the working revision plus local differences. The reviewed Compose file is modified and infra/dapr/components-podman, backend/start-all.bat and frontend/start.bat were untracked. Include reviewed non-secret files in the pilot checkout. Keep infra/.env private. Capture image digests, ports, provider versions and current health. Resolve mutable RustFS and AWS CLI latest tags to tested versions for repeatability.
2. Install Podman for Windows with a dedicated Linux machine and a compatible standalone Compose provider. [Podman delegates Compose to an external provider](https://docs.podman.io/en/latest/markdown/podman-compose.1.html). Record the executable selected, pin it through PODMAN_COMPOSE_PROVIDER and verify it works with Docker Desktop closed. Use the same machine and rootless connection throughout. Check free space for a second image store before building.
3. From infra run the preflight below. Initialize only if no suitable machine exists. Start only a stopped machine. Confirm the connection targets Podman. Compare rendered service names with Docker and check provider support for profiles, health conditions, --wait, --no-build, --pull and service network sharing. Avoid saving rendered secrets.

```powershell
podman machine list
# First setup only
podman machine init
podman machine start
podman system connection list
podman info
.\start-infrastructure.bat version
.\start-infrastructure.bat config --services
.\start-infrastructure.bat --profile apps config --services
.\start-infrastructure.bat up --help
```

The current Podman configuration defines nine infrastructure services and 34 services with the apps profile.

4. Use synthetic data first. Never mount writable storage in two engines at once.
5. Test the existing YAML first. If short names fail, qualify Docker Hub images and Containerfile bases with docker.io, including library for official images. Preserve quay.io references. Check Maven Temurin 25 builder availability, Java 25 release and runtime compatibility. Verify Windows mounts for SQL, realm JSON, collector config and all three Dapr YAML files. Confirm service DNS on hrms-network.

## 4. Bring up and validate in stages

Run from infra. Stop at each failed check. Inspect .\start-infrastructure.bat --profile apps logs for affected services and redact secrets before sharing.

```powershell
.\start-infrastructure.bat up -d --wait postgres redis
.\start-infrastructure.bat up -d kafka keycloak vault minio zipkin otel-collector minio-init
.\start-infrastructure.bat ps -a
# Wait for the infrastructure checks below
.\start-infrastructure.bat --profile apps build api-gateway user-iam-service audit-log-service
.\start-infrastructure.bat --profile apps up -d --no-build api-gateway api-gateway-dapr user-iam-service user-iam-service-dapr audit-log-service audit-log-service-dapr
# Expand only once invocation works
.\start-infrastructure.bat --profile apps build
.\start-infrastructure.bat --profile apps up -d --no-build
.\start-infrastructure.bat --profile apps ps -a
```

If Compose builds fail, test podman build -f ../backend/api-gateway/Containerfile -t localhost/hrms/api-gateway:dev ../backend and map that image explicitly in a pilot Compose override before using --no-build. If --wait is unsupported, poll health with podman inspect before proceeding. If service namespace sharing fails, test another provider or prototype one Podman pod per app pair before migrating further.

| Gate | Required evidence |
|---|---|
| Infrastructure | PostgreSQL databases initialized, Redis responds, Keycloak realm loads, Vault secrets resolve, Kafka works internally at kafka:29092 and from host at localhost:9092. Verify Zipkin and collector delivery. |
| Object storage | minio is RustFS. Independently list hrms-onboarding-docs, hrms-bgv-reports, hrms-form16-vault and hrms-contracts. The init script masks failures with true. Upload and retrieve a test object and compare hashes. |
| Dapr | Verify each sidecar shares its app network, localhost ports 3500 and 50001 work, app ports 8080–8091 match, discovery reaches peers and Kafka events reach a subscriber. Repeat after replacing one pair. |
| Full stack | Expect 33 running services and minio-init exited successfully. Test sign-in, API routing and stored data. |
| Recovery | Restart the machine and verify startup ordering, restart policies and persisted records. Document explicit compose up if automatic startup differs. Repeat three no-build restarts and verify stable image IDs. |

## 5. Transfer retained data only after a restore rehearsal

Freeze writes, drain jobs and record a consistent checkpoint. Identify actual mounts with the source runtime inspection command. Keep encrypted exports outside the repository. Restore into **new** Podman volumes before starting applications because Hibernate schema update is enabled.

| Compose volume | Transfer and acceptance |
|---|---|
| postgres_data | Export roles and per-database logical dumps including Keycloak. Restore with compatible PostgreSQL 16 tools into clean databases, avoiding duplicate initialization. Compare roles, row counts, sequences and login. |
| redis_data | Confirm whether disposable. Otherwise create and verify a consistent persistence snapshot using the configured RDB/AOF mode, restore offline and compare keys and TTLs. |
| kafka_data | Verify broker log directories actually use this mount. For retained events use supported replication or a rehearsed offline backup including KRaft metadata and matching broker identity. Compare topics, offsets and consumer lag. |
| minio_data | Copy through S3-compatible tooling. Inventory versions, policies and metadata separately. Compare object counts and checksums. |

Reprovision ephemeral Vault state from an approved source. Rehearse recovery before any cutover. Never use down -v or delete the original machine during evaluation.

## 6. Decision and rollback

Run each engine separately with matching CPU and memory budgets, Kubernetes off, optional tools excluded and identical image versions. Repeat three times. Measure Windows total memory above the same idle baseline, VM and desktop processes, container stats, startup time, peak build memory, API p95 latency and disk growth after ten restarts and one source change. Sample after ten minutes idle and during the same ten-minute request replay. Compare medians. Avoid double counting WSL and container memory.

**Suggested acceptance criteria** — all functional and restore checks pass, zero new image IDs on unchanged restarts, at least 10% lower host RAM under load and no more than 10% p95 regression. If savings are marginal, keep Docker with the corrected startup workflow.

See [the cutover notes](CUTOVER.md) for the outcome of this plan.

**Rollback** was available only during the pilot. The original installation has been removed.


