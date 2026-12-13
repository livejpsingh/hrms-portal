# HRMS Portal — Local Debugging Guide (Docker Desktop + IntelliJ IDEA)

This guide explains how to debug all HRMS backend microservices and inspect API payloads / internal service-to-service calls in **IntelliJ IDEA** while running backing infrastructure in **Docker Desktop**.

---

## Why Hybrid Debugging?

Running all Spring Boot services as Docker images makes it harder to set breakpoints and step through internal API calls. Instead, use the **Hybrid Local Debug** setup:

- **Docker Desktop** runs only the backing infrastructure (`postgres`, `redis`, `kafka`, `keycloak`, `vault`, `minio`, `zipkin`, `otel-collector`).
- **IntelliJ IDEA** runs and debugs the Spring Boot microservices (`api-gateway` + domain services) directly on your host machine with full breakpoints, hot-swap, and request/response inspection.

*(If you still want to debug a service while it runs inside Docker, see [Option B: Remote JVM Debugging Inside Docker](#option-b-remote-jvm-debugging-inside-docker).)*

---

## Option A: Hybrid Local Debug (Recommended)

### Step 1: Stop Old App Containers (Free Ports `8080`–`8091`)

If you previously started application containers in Docker, stop them so IntelliJ IDEA can bind to ports `8080`–`8091`:

```powershell
docker compose -f infra/docker-compose.yml --profile apps stop
```

Or stop specific standalone containers if any exist:

```powershell
docker stop hrms-api-gateway hrms-user-iam-service hrms-cache-management-service hrms-frontend
```

### Step 2: Start Infrastructure Only in Docker Desktop

Run the provided infrastructure script from the repository root:

```powershell
.\infra\start-infrastructure.bat
```

Or directly with Docker Compose:

```powershell
docker compose -f infra/docker-compose.yml up -d --wait postgres redis
docker compose -f infra/docker-compose.yml up -d kafka keycloak vault minio zipkin otel-collector minio-init
```

Verify infrastructure containers are healthy:

```powershell
docker compose -f infra/docker-compose.yml ps
```

| Service | Host Port | Local Credentials / URL |
| :--- | :--- | :--- |
| PostgreSQL 16 | `5432` | `hrms_admin` / `hrms_dev_password` |
| Redis 7 | `6379` | — |
| Apache Kafka | `9092`, `9093` | `localhost:9092` |
| Keycloak 26 | `8180` | `http://localhost:8180` (`admin` / `admin_dev_password`) |
| Vault 1.18 | `8200` | `http://localhost:8200` (Token: `hrms-dev-root-token`) |
| MinIO / RustFS | `9000`, `9001` | `http://localhost:9001` (`hrms_minio_admin` / `hrms_dev_minio_password`) |
| Zipkin | `9411` | `http://localhost:9411` |

### Step 3: Configure & Debug Services in IntelliJ IDEA

1. Open `backend/pom.xml` as a Maven project in **IntelliJ IDEA** (Project SDK: **JDK 25**).
2. For each microservice you want to debug, create a **Spring Boot** (or **Application**) Run/Debug Configuration and set the **Environment variables** from the table below.
3. Click the **Debug** icon (Shift+F9) in IntelliJ IDEA.

#### Common Environment Variables (All DB-backed Services)

```text
DB_HOST=localhost
DB_PORT=5432
DB_USER=hrms_admin
DB_PASSWORD=hrms_dev_password
REDIS_HOST=localhost
REDIS_PORT=6379
SPRING_JPA_HIBERNATE_DDL_AUTO=update
```

#### Per-Service Ports & Database Names

| Service | Main Class / Module | Port | `DB_NAME` | Extra Env Vars |
| :--- | :--- | :--- | :--- | :--- |
| `api-gateway` | `ApiGatewayApplication` | `8080` | — | `SPRING_CLOUD_COMPATIBILITY_VERIFIER_ENABLED=false`, `KEYCLOAK_ISSUER_URI=http://localhost:8180/realms/hrms-enterprise`, `KEYCLOAK_JWKS_URI=http://localhost:8180/realms/hrms-enterprise/protocol/openid-connect/certs`, `CORS_ALLOWED_ORIGIN=http://localhost:4200` |
| `user-iam-service` | `UserIamApplication` | `8081` | `hrms_iam_db` | `HRMS_ENV=dev` |
| `cache-management-service` | `CacheManagementApplication` | `8082` | `hrms_cache_meta_db` | `HRMS_ENV=dev` |
| `recruitment-service` | `RecruitmentApplication` | `8083` | `hrms_recruitment_db` | `HRMS_ENV=dev` |
| `risk-audit-service` | `RiskAuditServiceApplication` | `8084` | `hrms_risk_db` | — |
| `bgv-service` | `BgvServiceApplication` | `8085` | `hrms_bgv_db` | `BGV_WEBHOOK_SECRET=hrms-bgv-dev-secret` |
| `onboarding-docs-service` | `OnboardingDocsServiceApplication` | `8086` | `hrms_onboarding_db` | — |
| `employee-master-service` | `EmployeeMasterApplication` | `8087` | `hrms_employee_db` | `HRMS_ENV=dev` |
| `payroll-statutory-service` | `PayrollStatutoryApplication` | `8088` | `hrms_payroll_db` | — |
| `audit-log-service` | `AuditLogApplication` | `8089` | `hrms_audit_db` | — |
| `notification-pdf-service` | `NotificationPdfApplication` | `8090` | `hrms_notif_db` | — |
| `time-attendance-service` | `TimeAttendanceApplication` | `8091` | `hrms_time_db` | — |

> **Note on `api-gateway` routing during local IntelliJ debug:**
> `backend/api-gateway/src/main/resources/application.yml` routes to `DAPR_SIDECAR_URL` (`http://localhost:3500`) by default, while `application-docker.yml` routes to Docker container hostnames (`http://hrms-user-iam-service:8081`, etc.).
> If you are running without Dapr locally, either:
> - Call the service port directly in Postman/Swagger (e.g., `http://localhost:8081/api/v1/iam/me`), **or**
> - Add an `application-local.yml` in `api-gateway/src/main/resources/` pointing routes to `http://localhost:8081`..`8091` and set `SPRING_PROFILES_ACTIVE=local`.

### Step 4: Run the Angular Frontend Locally

```powershell
cd frontend
npm start
```

Open **http://localhost:4200** in your browser.

---

## Option B: Remote JVM Debugging Inside Docker

If you want to keep some services running inside Docker (via `.\infra\start-service.bat <service-name>` or `docker compose -f infra/docker-compose.yml --profile apps up -d`) and still attach IntelliJ IDEA's debugger:

1. Expose debug port `5005` and set `JAVA_TOOL_OPTIONS` on the container (example for `user-iam-service`):

   ```yaml
   ports:
     - "8081:8081"
     - "5005:5005"
   environment:
     JAVA_TOOL_OPTIONS: "-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=*:5005"
   ```

2. Rebuild/restart that service:

   ```powershell
   .\infra\start-service.bat user-iam-service
   ```

3. In **IntelliJ IDEA**:
   - Go to **Run → Edit Configurations → `+` → Remote JVM Debug**.
   - Set **Host:** `localhost`, **Port:** `5005`.
   - Click **Debug** to attach to the container and hit breakpoints inside your Java code.

*(Use distinct host debug ports—e.g. `5005`, `5006`, `5007`—if attaching to multiple Dockerized services at once.)*
