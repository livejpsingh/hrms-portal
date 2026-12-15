# Enterprise HRMS Portal — Architecture, System Design & Delivery Plan

Production-grade Human Resource Management System (HRMS) designed for large-scale **IT Service-based enterprises** (comparable to TCS, HCL, Wipro) supporting hundreds of thousands of employees, contractors, and millions of candidate/alumni records.

## Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | Angular (Latest, Standalone + Signals) | Modular SPA with lazy-loaded feature domains, SSO integration |
| **API Gateway** | Spring Boot 4.0.2 + Spring Cloud Gateway (JDK 25) | Edge routing, rate limiting, JWT/SAML token relay, Dapr ingress |
| **Service Mesh / Runtime** | Dapr (Distributed Application Runtime) | Service-to-service invocation, Pub/Sub, Secrets, State, mTLS, Tracing |
| **Backend Services** | Spring Boot 4.0.2 + JDK 25 (Virtual Threads) | Independent domain microservices with Database-per-Service |
| **IAM / SSO / RBAC** | Keycloak (Open Source) | SAML 2.0 + OAuth 2.0 / OIDC, RBAC, MFA, Federation |
| **Distributed Caching** | Redis + Dedicated Cache Service + `hrms-cache-starter` JAR | Centralized key/value & TTL governance + shared client library |
| **Event Streaming** | Apache Kafka (via Dapr Pub/Sub) | High-throughput async events, payroll batching, BGV webhooks, audit |
| **Databases** | PostgreSQL (per service) + Object Storage (MinIO/S3) | Transactional isolation per bounded context + WORM document vault |
| **Observability** | OpenTelemetry, Prometheus, Grafana, Loki | Distributed tracing, metrics, centralized structured logging |

## Documentation Index

1. [00 — Requirement Understanding & Production Gap Analysis](docs/00-requirement-understanding-and-gaps.md)
2. [01 — High-Level Design (HLD) & System Architecture](docs/01-architecture-and-hld.md)
3. [02 — Low-Level Design (LLD): Services, Data, Cache JAR & IAM](docs/02-lld-services-and-data.md)
4. [03 — Sequence Diagrams](docs/03-sequence-diagrams.md)
5. [04 — ADR: Apache Kafka vs RabbitMQ for Million-User Scale](docs/04-adr-kafka-vs-rabbitmq.md)
6. [05 — JIRA Epics & User Stories (MVP & Full Scope)](docs/05-jira-epics-and-stories.md)
7. [06 — Implementation Roadmap & Delivery Plan](docs/06-roadmap.md)
8. [Sample Data Workbook (Excel)](data/hrms-sample-data.xlsx) — 13-sheet relational sample dataset across all microservices for dev/QA seeding.
8. [Sample Data Workbook (Excel)](data/hrms-sample-data.xlsx) — 13-sheet relational sample dataset across all microservices for dev/QA seeding.

9. [Frontend Documentation (Angular + Tailwind CSS + Keycloak SSO)](docs/front-end-docs/README.md) — Frontend architecture, single-screen SSO login, RBAC dashboards, API contracts, and DPDP/GDPR security spec.
9. [Frontend Documentation (Angular + Tailwind CSS + Keycloak SSO)](docs/front-end-docs/README.md) — Frontend architecture, single-screen SSO login, RBAC dashboards, API contracts, and DPDP/GDPR security spec.

### Developer guides

- [Splunk — collect logs and trace a request across services](docs/splunk/README.md)
- [SonarQube — test, scan and review Java and Angular changes](docs/sonarqube/README.md)

## Local Docker Startup

For local Java and Angular analysis, follow the [SonarQube setup and scan instructions](infra/sonarqube/README.md).

For service-by-service Docker and Kubernetes logs, see [Local Splunk setup and searches](infra/splunk/README.md). The optional [HRMS service logs dashboard](http://127.0.0.1:8000/en-US/app/search/hrms_service_logs) runs on localhost.

Install and start Docker Desktop, then run [infra/start-infrastructure.bat](infra/start-infrastructure.bat) to start PostgreSQL and the supporting infrastructure. Start a backend container by running that service's `start.bat`, for example [backend/user-iam-service/start.bat](backend/user-iam-service/start.bat). Each script builds and starts only the selected service, along with PostgreSQL and Redis. The API gateway listens on port 8080 inside Docker and is exposed on host port 8181 by default; change `API_GATEWAY_HOST_PORT` in `infra/.env` if needed. The gateway also expects a Dapr sidecar on the host at port 3500 for service routes.

Local development database credentials default to `hrms_admin` / `hrms_dev_password`. Set `POSTGRES_USER` and `POSTGRES_PASSWORD` in `infra/.env` to override them; the values are passed to backend containers. For a service started directly on the host, also set `DB_USER` and `DB_PASSWORD` in that process's environment. These are development-only credentials; do not use them in shared or production environments. Use separate, least-privilege database users per service outside local development. PostgreSQL creates the databases on the first initialization of its data volume:

| Service | Database |
| --- | --- |
| Keycloak | `keycloak` |
| User IAM | `hrms_iam_db` |
| Cache management | `hrms_cache_meta_db` |
| Recruitment | `hrms_recruitment_db` |
| Risk audit | `hrms_risk_db` |
| Background verification | `hrms_bgv_db` |
| Onboarding documents | `hrms_onboarding_db` |
| Employee master | `hrms_employee_db` |
| Payroll statutory | `hrms_payroll_db` |
| Audit log | `hrms_audit_db` |
| Notification/PDF | `hrms_notif_db` |
| Time attendance | `hrms_time_db` |

Compose backend containers use Hibernate `ddl-auto=update` for local startup only; normal application configuration remains `validate`. Existing PostgreSQL volumes retain their original credentials and are not reinitialized when the password or initialization script changes.
