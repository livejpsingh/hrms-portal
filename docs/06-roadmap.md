# 06 — Implementation Roadmap & Delivery Plan

**Last Updated:** 2026-12-29

## 1. Phased Delivery Strategy

```mermaid
flowchart LR
    P0["Phase 0: Platform & IAM<br/>(Weeks 1–4)"] --> P1["Phase 1: MVP Core HRMS<br/>(Weeks 5–12)"]
    P1 --> P2["Phase 2: Statutory, Time & Offboarding<br/>(Weeks 13–20)"]
    P2 --> P3["Phase 3: IT Services Scale & Compliance<br/>(Weeks 21–26)"]
```

### Phase 0: Platform, IAM & Cache Foundation (Weeks 1–4)
- **Requirements Covered**: `FR-01`, `FR-02`, `FR-14`, `NFR-01`, `NFR-03`, `NFR-04`, `NFR-05`, `NFR-06`, `NFR-07`, `NFR-09`, `NFR-10`, `NFR-12`.
- **Infrastructure**: Kubernetes (Podman Compose for local dev), PostgreSQL cluster (DB-per-service), Redis Cluster, Apache Kafka (3+ brokers), HashiCorp Vault, MinIO WORM storage, Dapr control plane.
- **Core Modules**:
  - `api-gateway` (Spring Boot 4.0.2 + JDK 25 + Spring Cloud Gateway + Dapr).
  - `hrms-cache-starter.jar` + `cache-management-service`.
  - Shared Transactional Outbox + Idempotency module, Vault AES-256-GCM PII encryption, OpenTelemetry + Prometheus/Grafana/Loki.
  - **Keycloak** configured with OAuth 2.0/OIDC + SAML 2.0 brokering + RBAC roles.
  - Angular 19+ shell app with SSO login, route guards, and layout.

### Phase 1: MVP Core HRMS (Weeks 5–12)
- **Requirements Covered**: `FR-03`, `FR-04`, `FR-05`, `FR-06`, `FR-07`, `FR-08`, `FR-09`, `FR-10` (ECR/PAN/TAN), `FR-13`, `FR-15`, `NFR-02`, `NFR-08`.
- **End-to-End Hiring to Payroll MVP**:
  - `recruitment-service` (Requisitions, JDs, Candidate pipeline).
  - `risk-audit-service` (Pre-onboarding JD match, duplicate PAN/UAN check, Maker-Checker UI).
  - `bgv-service` (1st external BGV vendor adapter, HMAC webhook, MinIO WORM report storage).
  - `onboarding-docs-service` + `notification-pdf-service` (Offer Letter, Joining Letter, NDA PDFs).
  - `employee-master-service` (FTE/Contractor profile, Employer Entity mapping, Bench/Project allocation).
  - `payroll-statutory-service` (Monthly payroll batch via 32-partition Kafka workers, Payslip PDF, EPFO ECR, PAN/TAN validation).
  - `audit-log-service` (Immutable append-only Kafka consumer).
- **Exit Criteria**: 1,000-user load test passing `< 200ms` P95 read latency; `>= 85%` cache hit ratio; full SAML + OIDC login; end-to-end candidate -> risk/BGV -> employee -> payslip demo.

### Phase 2: Statutory Depth, Time & Offboarding (Weeks 13–20)
- **Requirements Covered**: `FR-10` (Form 16), `FR-11`, `FR-12`, `FR-05` (FnF Maker-Checker).
- **Capabilities**:
  - **Form 16 (Part A & B)** bulk generator with digital signatures, TRACES reconciliation, and WORM archival.
  - `time-attendance-service` (Shift rosters, Leave management, Client Timesheets feeding into Payroll LOP/allowances).
  - **Offboarding & FnF** (Resignation workflow, IT/Admin/PM asset clearance, Full & Final payout with Maker-Checker, Relieving/Experience letters).
  - **E-Sign Integration** (Aadhaar eSign / DocuSign) for legally binding contracts.

### Phase 3: IT Services Scale, Chaos Testing & Compliance (Weeks 21–26)
- **Requirements Covered**: `NFR-02` (500k payroll < 30m), `NFR-07` (DPDP/GDPR retention), `NFR-11` (`99.95%` SLA, Multi-AZ DR).
- **Capabilities**:
  - **Bench & Project Allocation Optimization**: Client-specific BGV/NDA gates, utilization dashboards.
  - **Scale & Chaos Engineering**: 500,000-employee payroll stress test (`< 30 mins`), Kafka broker failover, Redis node failover, Multi-AZ DR drills (`RPO <= 5m`, `RTO <= 30m`).
  - **DPDP / GDPR Compliance**: Automated PII retention/anonymization jobs and Auditor self-service export portal.

---

## 2. Production Risk Register & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **Dual-write inconsistency** (DB updated, Kafka event lost) | High (Orphaned onboarding/payroll) | Mandatory **Transactional Outbox Pattern** + `processed_events` idempotency (`NFR-05`) |
| **Cache Stampede** during Form 16 / Appraisal release | High (DB saturation) | `hrms-cache-starter.jar` single-flight locks + L1 Caffeine + TTL jitter (`NFR-03`) |
| **BGV Vendor Webhook Downtime / Replay Attack** | Medium–High | HMAC-SHA256 signature + 5-min timestamp window + idempotent `case_id` + polling fallback (`NFR-09`) |
| **Spring Boot 4.0.2 / JDK 25 Ecosystem Compatibility** | Medium | Pin BOM in Phase 0; run integration tests with Testcontainers (`NFR-12`) |
| **PII Leakage (PAN, Salary, Bank Account)** | Critical | Field-level AES-256-GCM encryption via Vault keys; log scrubbing; strict RBAC + ABAC (`NFR-07`) |

---

## 3. UX Shell, PDF Generation & Real Email Trigger Rollout Alignment (`HRMS-E9`)

Following the December 2026 UI prototype E2E audit (`docs/ui-prototype/`), the following enhancements (`HRMS-E9`: `HRMS-901..HRMS-907`) are integrated into the **Phase 0 / Phase 1 MVP** rollout without expanding timeline scope:
- **Phase 0 (IAM & Angular Shell — `HRMS-902`, `HRMS-903`, `HRMS-904`, `HRMS-907`)**:
  - Clean login screen branding (`HRMS Portal — Complete HR Solution`) with 10-role IT services & IT/product software company RBAC (`ROLE_EMPLOYEE`, `ROLE_MANAGER`, `ROLE_PRODUCT_MANAGER`, `ROLE_HR_OPS`, `ROLE_HR_RECRUITER`, `ROLE_HR_HEAD`, `ROLE_FINANCE`, `ROLE_RISK_AUDITOR`, `ROLE_VP_HEAD`, `ROLE_SUPER_ADMIN`).
  - Top-right header profile dropdown (User Details, Manage Account, Change Photo with PNG/JPEG/WEBP `<= 2 MB` validation, Sign Out last), restricted Role Switcher (`ROLE_SUPER_ADMIN`, `ROLE_HR_HEAD`, `ROLE_VP_HEAD` only), default icon-only left sidebar with unclipped hover tooltips, and canonical `<h1 id="screen-heading">` per screen.
- **Phase 1 (Onboarding PDFs, Audit Fixes & Real Email Trigger — `HRMS-901`, `HRMS-905`, `HRMS-906`)**:
  - Instant browser-downloadable **Offer Letter** and **Appointment Letter** PDFs (`SCR-08` / `onboarding-docs-service` / `notification-pdf-service`) plus real file exports for BGV Report PDF, Form 16 PDF, EPFO ECR `.txt`, and Audit Log `.csv`.
  - Header Notification Bar backed by Transactional Outbox -> Kafka topic **`hrms.notifications.events`** -> `notification-pdf-service` -> SMTP/AWS SES real email dispatch (DPDP-redacted templates) + `/api/v1/notifications/stream` SSE/WebSocket push.
