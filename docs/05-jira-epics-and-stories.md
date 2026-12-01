# 05 — JIRA Epics & User Stories (MVP & Production Scope)

> **Estimation Scale**: Fibonacci Story Points (`1, 2, 3, 5, 8, 13`).
> **MVP Scope**: Epics `HRMS-E1` through `HRMS-E8` (core stories marked `[MVP]`). Every story traces to `FR-01..FR-15` and `NFR-01..NFR-12`.

---

## Epic `HRMS-E1`: Platform Foundation, API Gateway & Dapr Mesh
- **Goal**: Establish JDK 25 + Spring Boot 4.2.0 baseline, Spring Cloud API Gateway, Dapr sidecar mesh, Kafka, MinIO, Vault, and Observability.
- **Stories**:
  - `HRMS-101 [MVP]` **(5 pts)** `[NFR-01, NFR-12]`: Scaffold Spring Boot 4.2.0 + JDK 25 parent BOM with Virtual Threads enabled and Testcontainers suite.
  - `HRMS-102 [MVP]` **(8 pts)** `[FR-01, NFR-01, NFR-06]`: Implement Spring Cloud API Gateway with Keycloak JWT validation, Redis distributed rate limiting, and Dapr service invocation routing.
  - `HRMS-103 [MVP]` **(5 pts)** `[NFR-06, NFR-09]`: Configure Dapr components (`pubsub.kafka`, `secretstores.vault`, mTLS, resiliency policies with circuit breakers & retries).
  - `HRMS-104 [MVP]` **(5 pts)** `[NFR-04, NFR-05]`: Implement shared Transactional Outbox + Idempotency (`event_id`) starter module and Kafka `<topic>.dlq` handler.
  - `HRMS-105 [MVP]` **(5 pts)** `[NFR-10]`: Configure OpenTelemetry W3C TraceContext propagation, structured JSON log masking, and Prometheus/Grafana/Loki dashboards.
  - `HRMS-106 [MVP]` **(5 pts)** `[NFR-07]`: Implement Vault-backed AES-256-GCM field-level PII encryption utility for PAN, Aadhaar, Bank Account, and Salary columns.

---

## Epic `HRMS-E2`: Distributed Redis Cache Service & `hrms-cache-starter.jar`
- **Goal**: Centralize cache key/TTL governance and provide an embeddable optimization JAR for all microservices.
- **Stories**:
  - `HRMS-201 [MVP]` **(8 pts)** `[FR-14, NFR-03]`: Build `hrms-cache-starter.jar` with L1 Caffeine + L2 Redis Cluster, deterministic key builder, TTL jitter, null-sentinel, and single-flight stampede lock.
  - `HRMS-202 [MVP]` **(5 pts)** `[FR-14, NFR-03]`: Build `cache-management-service` with policy CRUD APIs (`hrms_cache_meta_db`), manual eviction, and Prometheus hit/miss metrics.
  - `HRMS-203 [MVP]` **(5 pts)** `[FR-14, NFR-03]`: Implement cross-service cache invalidation via Kafka domain events -> Redis Pub/Sub `hrms:cache:invalidation` -> L1 eviction.

---

## Epic `HRMS-E3`: User Management, Keycloak SSO (SAML + OAuth2) & RBAC
- **Goal**: Secure enterprise identity with dual-protocol SSO and fine-grained RBAC.
- **Stories**:
  - `HRMS-301 [MVP]` **(8 pts)** `[FR-02]`: Configure Keycloak realm `hrms-enterprise`, OAuth 2.0/OIDC PKCE client for Angular SPA, and confidential client for API Gateway.
  - `HRMS-302 [MVP]` **(8 pts)** `[FR-02]`: Configure SAML 2.0 Identity Brokering (Azure AD / Okta) + SAML IdP mapper for enterprise group-to-RBAC role translation.
  - `HRMS-303 [MVP]` **(5 pts)** `[FR-02, NFR-04]`: Build `user-iam-service` (`hrms_iam_db`) to sync user metadata, reporting hierarchy, and project-level ABAC attributes.
  - `HRMS-304 [MVP]` **(5 pts)** `[FR-01, FR-02]`: Implement Angular Auth Guard, silent token refresh, and role-based route/component directives.

---

## Epic `HRMS-E4`: Recruitment, JD Management & Pre-Onboarding Risk/Audit
- **Goal**: Manage hiring pipeline and enforce pre-onboarding Risk, Audit, and JD compliance checks.
- **Stories**:
  - `HRMS-401 [MVP]` **(5 pts)** `[FR-03]`: Build `recruitment-service` (`hrms_recruitment_db`) for Job Requisitions, structured JD competency matrix, and candidate ATS pipeline.
  - `HRMS-402 [MVP]` **(8 pts)** `[FR-04]`: Build `risk-audit-service` (`hrms_risk_db`) to compute `jd_match_score` and run duplicate PAN/UAN/Aadhaar, cooling-off, and conflict checks.
  - `HRMS-403 [MVP]` **(5 pts)** `[FR-04, FR-05]`: Implement Maker-Checker 4-eyes approval UI in Angular for `ROLE_RISK_AUDITOR` to review & sign off `MEDIUM/HIGH` risk cases.

---

## Epic `HRMS-E5`: BGV Vendor Integration & Report Lifecycle
- **Goal**: Automate third-party BGV initiation and real-time report ingestion.
- **Stories**:
  - `HRMS-501 [MVP]` **(8 pts)** `[FR-06]`: Build `bgv-service` (`hrms_bgv_db`) with `BgvVendorAdapter` interface, outbound case submission, and polling fallback (`NFR-09`).
  - `HRMS-502 [MVP]` **(5 pts)** `[FR-06]`: Implement HMAC-SHA256 verified webhook endpoint for BGV report updates (Education, Employment, Criminal, Address, UAN History).
  - `HRMS-503 [MVP]` **(3 pts)** `[FR-06, NFR-08]`: Archive BGV report PDFs in MinIO WORM vault with SHA-256 checksums and emit `bgv.report.updated` to Kafka.

---

## Epic `HRMS-E6`: Digital Onboarding, Legal Contracts & Employee Master
- **Goal**: Automate Offer/Joining/NDA letters and establish Employee-Employer & Project allocation records.
- **Stories**:
  - `HRMS-601 [MVP]` **(8 pts)** `[FR-07, FR-13]`: Build `onboarding-docs-service` + `notification-pdf-service` templates for Offer Letter, Joining Letter, Appointment Letter, IP Assignment, and NDA.
  - `HRMS-602 [MVP]` **(5 pts)** `[FR-07, NFR-08]`: Integrate e-Sign workflow and MinIO WORM Object Lock archival with SHA-256 verification for signed legal documents.
  - `HRMS-603 [MVP]` **(8 pts)** `[FR-08]`: Build `employee-master-service` (`hrms_employee_db`) for FTE/Contractor profiles, Employee-Employer legal entity mapping, and Bench/Project allocation.
  - `HRMS-604 [Phase 2]` **(8 pts)** `[FR-12]`: Implement Offboarding, IT/Admin/PM Asset Clearance, and automated Relieving/Experience Letter generation.

---

## Epic `HRMS-E7`: Payroll, EPFO, TAN, PAN & Form 16 Statutory Compliance
- **Goal**: High-throughput payroll engine and full Indian IT-services statutory compliance.
- **Stories**:
  - `HRMS-701 [MVP]` **(8 pts)** `[FR-09, FR-10, NFR-07]`: Build `payroll-statutory-service` (`hrms_payroll_db`) with CTC salary structure, encrypted PAN/Bank PII, and Employer TAN/EPFO master.
  - `HRMS-702 [MVP]` **(13 pts)** `[FR-09, FR-13, NFR-02]`: Implement 32-partition Kafka payroll batch engine (CTC, EPF 12%, PT, TDS Old/New regime) + async Payslip PDF generation.
  - `HRMS-703 [MVP]` **(5 pts)** `[FR-10]`: Implement **EPFO ECR** file generator (UAN-mapped) and validation against UAN master.
  - `HRMS-704 [Phase 2]` **(8 pts)** `[FR-10, NFR-08]`: Implement **Form 16 (Part A & Part B)** bulk generator with digital signature, TRACES reconciliation, and WORM archival.
  - `HRMS-705 [Phase 2]` **(5 pts)** `[FR-05, FR-12]`: Implement Full & Final (FnF) settlement calculator (leave encashment, gratuity, notice recovery) with Maker-Checker approval.

---

## Epic `HRMS-E8`: Time, Leave, Shift, Immutable Audit & Compliance
- **Goal**: Feed attendance/timesheets into payroll & billing, and ensure 100% compliance auditability & DR readiness.
- **Stories**:
  - `HRMS-801 [Phase 2]` **(8 pts)** `[FR-11]`: Build `time-attendance-service` (`hrms_time_db`) for shift rosters, leave approvals, and client-billable timesheets feeding into Payroll LOP/allowances.
  - `HRMS-802 [MVP]` **(5 pts)** `[FR-15]`: Build `audit-log-service` (`hrms_audit_db`) consuming all Kafka domain events into an append-only compliance store (`REVOKE UPDATE, DELETE`).
  - `HRMS-803 [Phase 3]` **(8 pts)** `[NFR-07]`: Implement DPDP/GDPR data retention, PII anonymization jobs, and Auditor self-service export portal.
  - `HRMS-804 [Phase 3]` **(8 pts)** `[NFR-02, NFR-11]`: Execute 500k-employee payroll load test, multi-AZ failover drills (`RPO <= 5m`, `RTO <= 30m`), and Chaos Engineering suite.
