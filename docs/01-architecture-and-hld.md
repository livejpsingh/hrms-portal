# 01 — High-Level Design (HLD) & System Architecture

**Last Updated:** 2026-12-29

## 1. Architectural Principles
1. **Domain-Driven Design (DDD) & Database-per-Service**: Each bounded context is an independent Spring Boot 4.0.2 (JDK 25) microservice with its own isolated PostgreSQL schema/instance. Cross-service joins are strictly forbidden; data is composed via Dapr service invocation or replicated asynchronously via Kafka events (CQRS/materialized views).
2. **Dapr-First Sidecar Mesh**: Every microservice (including the Spring Cloud API Gateway) runs alongside a **Dapr sidecar** (`daprd`). Services never hardcode downstream URLs, Kafka client configs, or Vault SDKs—they use Dapr Building Blocks:
   - **Service-to-Service Invocation** (mTLS, automatic service discovery, retries)
   - **Pub/Sub** (backed by Apache Kafka)
   - **Secrets Management** (backed by HashiCorp Vault / Kubernetes Secrets)
   - **Distributed Tracing** (OpenTelemetry W3C TraceContext)
3. **Centralized Cache Governance + Embedded Optimization**: A dedicated `cache-management-service` governs cache namespaces, TTL policies, and cross-service invalidation, while every microservice embeds `hrms-cache-starter.jar` for ultra-low-latency direct Redis Cluster reads/writes.
4. **Dual-Protocol Identity (SAML 2.0 + OAuth 2.0 / OIDC)**: **Keycloak** acts as the central Identity Provider (IdP) and Identity Broker, supporting enterprise SAML 2.0 IdPs (e.g., Okta, Azure AD, ADFS) and modern OIDC/OAuth 2.0 flows for Angular SPA and B2B/BGV API clients.

---

## 2. System Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Client & External Channels"]
        ANG["Angular 19+ SPA<br/>(Icon-Only Shell, Profile Dropdown, Header Notif Bar)"]
        EXT_IDP["Enterprise IdP<br/>(SAML 2.0 / ADFS)"]
        BGV_VENDOR["External BGV Vendors<br/>(Webhooks / APIs)"]
        GOV_PORTAL["Statutory Portals<br/>(EPFO / TRACES / NSDL)"]
    end

    subgraph Edge["Edge & Identity Layer"]
        LB["L7 Load Balancer / WAF"]
        KC["Keycloak IAM<br/>(OAuth2/OIDC + SAML 2.0 + RBAC)"]
        GW["Spring Boot 4.0.2 API Gateway<br/>(JDK 25 + Spring Cloud Gateway + Dapr Sidecar)"]
    end

    subgraph Platform["Shared Platform & Caching"]
        REDIS[("Redis Cluster")]
        CACHE_SVC["Cache Management Service<br/>(Key/Value Governance + Invalidation)"]
        KAFKA[("Apache Kafka Cluster<br/>(Event Backbone + DLQ)")]
        VAULT["HashiCorp Vault<br/>(Secrets & Encryption Keys)"]
        MINIO[("S3 / MinIO WORM Vault<br/>(Contracts, BGV, Form 16)")]
    end

    subgraph Services["Domain Microservices (Spring Boot 4.0.2 + JDK 25 + hrms-cache-starter.jar + Dapr Sidecar)"]
        IAM_SVC["User & RBAC Service<br/>(Keycloak Sync + Org Roles)"]
        REC_SVC["Recruitment & JD Service<br/>(Requisitions, JD, Offers)"]
        RISK_SVC["Pre-Onboarding Risk & Audit Service<br/>(JD Match, Compliance, Maker-Checker)"]
        BGV_SVC["BGV Integration Service<br/>(Vendor Adapter, Reports)"]
        ONB_SVC["Onboarding & Legal Docs Service<br/>(Offer/Joining/NDA/E-Sign)"]
        EMP_SVC["Employee Master & Allocation Service<br/>(FTE/Contractor, Bench/Project)"]
        PAY_SVC["Payroll & Statutory Service<br/>(Salary, EPFO, TAN/PAN, Form 16)"]
        TIME_SVC["Time, Leave & Shift Service<br/>(Timesheets, Attendance)"]
        NOTIF_SVC["Notification & PDF Engine<br/>(PDFs, SMTP/SES Email, SSE/WS Feed)"]
        AUDIT_SVC["Immutable Audit Service<br/>(Append-only Compliance Log)"]
    end

    ANG -->|HTTPS| LB --> GW
    ANG <-->|OIDC / SAML SSO| KC
    EXT_IDP <-->|SAML 2.0 Federation| KC
    GW -->|Token Introspection / JWKS| KC
    BGV_VENDOR -->|Signed Webhook| LB

    GW <-->|Dapr Service Invocation| Services
    Services <-->|Dapr Pub/Sub| KAFKA
    Services <-->|Dapr Secrets| VAULT
    Services <-->|hrms-cache-starter.jar| REDIS
    CACHE_SVC <-->|Admin & Policy Sync| REDIS
    CACHE_SVC <-->|Invalidation Events| KAFKA
    ONB_SVC & BGV_SVC & PAY_SVC --> MINIO
    PAY_SVC -->|ECR / Form 24Q / 16| GOV_PORTAL
```

---

## 3. Technology Stack Deep-Dive (JDK 25 & Spring Boot 4.0.2)

- **JDK 25 (LTS)**:
  - **Virtual Threads (Project Loom)** enabled globally (`spring.threads.virtual.enabled=true`) across all microservices and the API Gateway, allowing high-concurrency blocking I/O (JDBC, Dapr gRPC/HTTP calls, PDF generation) with minimal memory footprint.
  - **Scoped Values** replace `ThreadLocal` for propagating tenant ID, correlation ID, and user security context safely across virtual threads.
- **Spring Boot 4.0.2**:
  - Built on Spring Framework 7 / Jakarta EE 11 baseline, native AOT readiness, enhanced HTTP Service Clients (`@HttpExchange`), and first-class OpenTelemetry observability.
- **Spring Cloud Gateway (Reactive / WebFlux)**:
  - Acts as the single ingress point, validating OAuth2 JWTs issued by Keycloak, enforcing Redis-backed distributed rate limiting, and forwarding requests to backend services via Dapr's `invoke` API (`http://localhost:3500/v1.0/invoke/<app-id>/method/<path>`).

---

## 4. Microservices Catalog & Database-per-Service Mapping

| Service (`app-id`) | Responsibility | Dedicated Database | Key Integrations |
| :--- | :--- | :--- | :--- |
| `api-gateway` | Edge routing, JWT validation, rate limiting, CORS, BFF aggregation | None (Stateless + Redis) | Keycloak, Dapr, Redis |
| `user-iam-service` | User profile metadata, avatar & account preferences (`PATCH /users/me/profile`, `POST /users/me/avatar`), Keycloak group/role sync, IT/product 10-role RBAC & privileged role switcher policy (`ROLE_SUPER_ADMIN`, `ROLE_HR_HEAD`, `ROLE_VP_HEAD`) | `hrms_iam_db` (PostgreSQL) | Keycloak Admin API, MinIO (Avatars), Kafka (`hrms.notifications.events`) |
| `cache-management-service` | Central cache registry, key/TTL policies, manual/event invalidation, stats | `hrms_cache_meta_db` (PostgreSQL) | Redis Cluster, Kafka |
| `recruitment-service` | Job requisitions, JD competency matrix, candidate ATS, interviews | `hrms_recruitment_db` (PostgreSQL) | Kafka, Notification |
| `risk-audit-service` | Pre-onboarding risk scoring, JD-vs-profile verification, maker-checker | `hrms_risk_db` (PostgreSQL) | Recruitment, BGV, Kafka |
| `bgv-service` | BGV vendor orchestration, webhook ingestion, report state machine | `hrms_bgv_db` (PostgreSQL) | External BGV APIs, MinIO, Kafka |
| `onboarding-docs-service` | Offer/Joining/Appointment letters, NDA, contracts, e-sign tracking | `hrms_onboarding_db` (PostgreSQL) | MinIO WORM, Notification, Kafka |
| `employee-master-service` | Employee/contractor core record, employer entity, bench/project allocation | `hrms_employee_db` (PostgreSQL) | Kafka, Cache JAR |
| `payroll-statutory-service` | CTC structure, monthly payroll, EPFO (UAN/ECR), PAN/TAN, Form 16, FnF | `hrms_payroll_db` (PostgreSQL) | Time Service, MinIO, Kafka |
| `time-attendance-service` | Shift rosters, leave balances, client-billable timesheets | `hrms_time_db` (PostgreSQL) | Employee Service, Kafka |
| `notification-pdf-service` | OpenPDF/Thymeleaf PDF generator (Offer, Appointment, Joining, Payslip, Form 16, BGV), idempotent Kafka consumer on `hrms.notifications.events`, SMTP/SES real email trigger (`notification_log`), and SSE/WebSocket header notification stream (`/api/v1/notifications/stream`) | `hrms_notif_db` (PostgreSQL) | MinIO, Kafka (`hrms.notifications.events`), SMTP / AWS SES, API Gateway SSE/WS |
| `audit-log-service` | Immutable append-only compliance & security event store | `hrms_audit_db` (PostgreSQL / Timescale) | Kafka (consumes all domains) |


---

## 5. Production-Grade Cross-Cutting Platform Architecture

- **Zero-Trust & Secrets (`NFR-06`, `NFR-07`)**: Dapr sidecars enforce mTLS across all east-west traffic. HashiCorp Vault supplies database credentials, HMAC keys, and AES-256-GCM data encryption keys (DEKs) for PII columns (PAN, Aadhaar, Bank Account, Salary).
- **Data Reliability (`NFR-04`, `NFR-05`)**: Every service implements the **Transactional Outbox** table alongside its domain tables; a relay publishes to Kafka via Dapr Pub/Sub, while consumers enforce `event_id` idempotency and route poison pills to `<topic>.dlq`.
- **WORM Document Vault (`NFR-08`)**: MinIO/S3 buckets for Offer/Joining Letters, NDA/Contracts, BGV Reports, and signed Form 16s use Object Lock (Compliance/Governance WORM mode) with SHA-256 integrity verification.
- **Observability (`NFR-10`, `FR-15`)**: OpenTelemetry W3C `traceparent` propagates from Angular -> Gateway -> Dapr -> Microservices -> Kafka; `audit-log-service` persists immutable compliance records.

---

## 6. Requirement Traceability Matrix (FR & NFR -> Architecture)

| Requirement IDs | Architecture Component / Service | Mechanism |
| :--- | :--- | :--- |
| `FR-01`, `NFR-01`, `NFR-12` | `api-gateway` + Angular SPA + JDK 25 | Spring Cloud Gateway, Virtual Threads, Dapr `invoke` |
| `FR-02`, `NFR-06` | Keycloak + `user-iam-service` | SAML 2.0 Brokering + OAuth2/OIDC + 10-role IT/Product RBAC (`ROLE_EMPLOYEE`, `ROLE_MANAGER`, `ROLE_PRODUCT_MANAGER`, `ROLE_HR_OPS`, `ROLE_HR_RECRUITER`, `ROLE_HR_HEAD`, `ROLE_FINANCE`, `ROLE_RISK_AUDITOR`, `ROLE_VP_HEAD`, `ROLE_SUPER_ADMIN`) + Privileged Role Switcher + mTLS |
| `FR-03`, `FR-04`, `FR-05` | `recruitment-service` + `risk-audit-service` | JD Matrix, Risk Scoring, Maker-Checker 4-eyes gate |
| `FR-06`, `FR-07`, `NFR-08` | `bgv-service` + `onboarding-docs-service` + MinIO | HMAC Webhooks, PDF Templates, WORM Object Lock |
| `FR-08`, `FR-11`, `FR-12` | `employee-master-service` + `time-attendance-service` | Bench/Project Allocation, Timesheets, Offboarding/FnF |
| `FR-09`, `FR-10`, `NFR-02` | `payroll-statutory-service` + Kafka | 32-Partition Workers, EPFO ECR, PAN/TAN, Form 16 |
| `FR-13` | `notification-pdf-service` | Transactional Outbox -> Kafka `hrms.notifications.events` -> SMTP/SES Real Email Trigger + In-App SSE/WebSocket Header Notification Bar + Async/On-Demand PDF Rendering |
| `FR-14`, `NFR-03` | `cache-management-service` + `hrms-cache-starter.jar` | L1 Caffeine + L2 Redis Cluster, Stampede Lock, Pub/Sub Eviction |
| `FR-15`, `NFR-05`, `NFR-09`, `NFR-10` | `audit-log-service` + Dapr + OpenTelemetry | Outbox + DLQ, Circuit Breakers, Distributed Tracing |
