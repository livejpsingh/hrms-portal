# 02 — Low-Level Design (LLD): Services, Data, Cache JAR & IAM

**Last Updated:** 2026-12-29

## 1. Centralized Redis Cache Service & `hrms-cache-starter.jar`

To avoid duplicated Redis boilerplate, inconsistent key naming, and stale data across 10+ microservices, caching is split into two cooperating components:

### 1.1 `cache-management-service` (Standalone Spring Boot 4.0.2 Service)
- **Role**: Control plane for distributed caching.
- **Database (`hrms_cache_meta_db`)**: Stores `cache_policy` (`namespace`, `ttl_seconds`, `max_entries`, `eviction_strategy`, `l1_enabled`, `pii_masked`).
- **Capabilities**:
  - Exposes Admin REST APIs (`/api/v1/cache/policies`, `/api/v1/cache/evict`, `/api/v1/cache/stats`).
  - Publishes cache invalidation broadcasts to Redis Pub/Sub channel `hrms:cache:invalidation` and Kafka topic `hrms.cache.invalidation` when domain events occur (e.g., `employee.updated`, `rbac.role.changed`).
  - Monitors Redis Cluster memory, hit/miss ratios, and hot keys via Micrometer/Prometheus.

### 1.2 `hrms-cache-starter.jar` (Shared Maven/Gradle Dependency)
Every domain microservice includes:
```xml
<dependency>
    <groupId>com.enterprise.hrms</groupId>
    <artifactId>hrms-cache-starter</artifactId>
    <version>1.0.0</version>
</dependency>
```
- **Auto-Configuration (`HrmsCacheAutoConfiguration`)**:
  - Registers `HrmsCacheClient` bean, Redis Lettuce connection pool, and optional **L1 Caffeine in-memory cache** (for ultra-hot read-mostly data like JD templates, RBAC permissions, and statutory tax slabs).
- **Deterministic Key Format**:
  `hrms:{env}:{service}:{namespace}:{tenantId}:{key}`
  Example: `hrms:prod:employee:profile:tcs-in:EMP104928`
- **Optimization Features**:
  1. **Cache-Aside with Single-Flight (Stampede Protection)**: Uses a per-key `ReentrantLock` (virtual-thread friendly) + Redis `SET NX PX` distributed lock so 10,000 concurrent requests for an expired key trigger only **1 DB query**.
  2. **Null-Value / Negative Caching**: Caches `NULL_SENTINEL` for 60s on missing IDs to prevent cache-penetration attacks.
  3. **TTL Jitter**: Adds `±10%` random jitter to TTLs to prevent synchronized mass expiration (thundering herd).
  4. **Annotation & Programmatic API**: `@HrmsCacheable(namespace = "emp-profile", ttl = 900)` + `cacheClient.getOrLoad(...)`.
  5. **L1 + L2 Coherency**: Subscribes to `hrms:cache:invalidation` so evicting a key in `cache-management-service` immediately clears L1 Caffeine across all microservice pods.

---

## 2. User Management & Keycloak IAM (SAML 2.0 + OAuth 2.0 / OIDC + RBAC)

### 2.1 Dual-Protocol SSO Design
- **Keycloak Realm**: `hrms-enterprise`
- **Protocol 1 — OAuth 2.0 / OIDC**:
  - `hrms-angular-spa` (Public Client, Authorization Code Flow + PKCE, short-lived Access Token 5m + Refresh Token 8h).
  - `hrms-api-gateway` (Confidential Client, validates JWT signature via Keycloak JWKS endpoint, extracts `realm_access.roles` and `resource_access`).
  - `hrms-b2b-client` (Client Credentials Grant for external BGV vendor APIs).
- **Protocol 2 — SAML 2.0**:
  - **Identity Brokering**: Keycloak acts as a SAML 2.0 Service Provider (SP) federating with corporate IdPs (Azure AD / Okta / ADFS) so employees log in with corporate AD credentials.
  - **Legacy SAML SP Support**: Keycloak also acts as a SAML 2.0 IdP for legacy internal HR/Finance tools (e.g., SAP/Oracle Payroll connectors) using the same unified user session.

### 2.2 RBAC & Fine-Grained Authorization Matrix (IT Services & IT/Product Software Enterprise)

| Role | Display Title | Scope | Key Permissions & Screen Visibility | Privileged Role Switcher? |
| :--- | :--- | :--- | :--- | :--- |
| `ROLE_EMPLOYEE` | Software Engineer (Employee) | Self | View own profile (`SCR-02`), payslips & Form 16 (`SCR-11`), Offer/Appointment/NDA Vault (`SCR-08`), apply leave & submit timesheets (`SCR-12`), initiate resignation/offboarding (`SCR-13`) | No |
| `ROLE_MANAGER` | Engineering Manager | Direct / Project Reports | All Employee capabilities + Team Dashboard (`SCR-02`), Job Requisitions (`SCR-04`), Team Allocation (`SCR-09`), Timesheet & Leave Approvals (`SCR-12`) | No |
| `ROLE_PRODUCT_MANAGER` | Product Manager | Product Suite / Squad | Team Dashboard (`SCR-02`), Product Engineering Requisitions & JD Matrix (`SCR-04`), Squad Allocation (`SCR-09`), Payslips (`SCR-11`), Timesheet Approvals (`SCR-12`) | No |
| `ROLE_HR_RECRUITER` | HR Recruiter | Talent Acquisition | Operations Command Center (`SCR-03`), Job Requisitions & JD Matrix (`SCR-04`), Candidate ATS & Pre-Onboarding Trigger (`SCR-05`), BGV Tracking (`SCR-07`), Payslips (`SCR-11`) | No |
| `ROLE_HR_OPS` | HR Operations | People Operations & Onboarding | Operations Command Center (`SCR-03`), Risk Queue (`SCR-06`), BGV Cases (`SCR-07`), Offer/Appointment/NDA PDF Generation & e-Sign Vault (`SCR-08`), Employee Master (`SCR-09`), Timesheets (`SCR-12`), Offboarding (`SCR-13`) | No |
| `ROLE_RISK_AUDITOR` | Risk & Compliance Auditor | Pre-Onboarding & Audit | Operations Command Center (`SCR-03`), Risk & 4-Eyes Maker-Checker Sign-Off (`SCR-06`), BGV WORM Reports (`SCR-07`), Immutable Audit Log Viewer (`SCR-15`), Payslips (`SCR-11`) | No |
| `ROLE_FINANCE` | Finance & Payroll | Payroll & Statutory | Operations Command Center (`SCR-03`), Payroll Batch Console, EPFO ECR & Form 16 (`SCR-10`), Offboarding FnF Maker-Checker (`SCR-13`), Audit Logs (`SCR-15`), Payslips (`SCR-11`) *(supersedes legacy `ROLE_PAYROLL_ADMIN`)* | No |
| `ROLE_HR_HEAD` | HR Head | Enterprise HR Leadership | All Talent, Risk, BGV, Onboarding, Employee Master, Payroll, Timesheet, Offboarding & Audit screens (`SCR-02..SCR-13`, `SCR-15`) | **Yes** (Can switch view role in header) |
| `ROLE_VP_HEAD` | VP Head | Engineering & Product Leadership | Executive & Team Dashboards (`SCR-02`, `SCR-03`), Requisitions (`SCR-04`), Offer/Appointment Vault (`SCR-08`), Allocation (`SCR-09`), Timesheets (`SCR-12`), Audit Logs (`SCR-15`) | **Yes** (Can switch view role in header) |
| `ROLE_SUPER_ADMIN` | Portal Admin | Platform & IAM | Full access across all screens (`SCR-02..SCR-15`) including Keycloak sync & Redis Cache Governance (`SCR-14`) | **Yes** (Can switch view role in header) |

> **Privileged Role Switcher Rule (`HRMS-904`)**: The header Role Switcher (`#header-role-container`) is rendered **only** when the authenticated JWT holds `ROLE_SUPER_ADMIN`, `ROLE_HR_HEAD`, or `ROLE_VP_HEAD`. Switching the active UI view role restricts visible sidebar screens in the shell while the backend API Gateway continues to enforce the caller's actual Keycloak JWT roles on every API call.

---

## 3. Core Domain Data Models (ERD)

```mermaid
erDiagram
    CANDIDATE ||--o{ JOB_APPLICATION : submits
    JOB_REQUISITION ||--o{ JOB_APPLICATION : receives
    JOB_APPLICATION ||--|| PRE_ONBOARDING_RISK_AUDIT : undergoes
    JOB_APPLICATION ||--o{ BGV_CASE : triggers
    BGV_CASE ||--o{ BGV_REPORT_ITEM : contains
    JOB_APPLICATION ||--o{ LEGAL_DOCUMENT : generates
    EMPLOYEE ||--o{ EMPLOYMENT_CONTRACT : signs
    EMPLOYEE ||--o{ PROJECT_ALLOCATION : assigned_to
    EMPLOYEE ||--o{ PAYROLL_RECORD : receives
    EMPLOYEE ||--|| STATUTORY_PROFILE : owns
    PAYROLL_RECORD ||--o{ FORM16_CERTIFICATE : summarizes

    STATUTORY_PROFILE {
        uuid id PK
        uuid employee_id FK
        string pan_encrypted
        string uan_number
        string pf_account_number
        string employer_tan
        string tax_regime
    }
    PRE_ONBOARDING_RISK_AUDIT {
        uuid id PK
        uuid application_id FK
        decimal jd_match_score
        string risk_level
        string maker_status
        string checker_status
        jsonb mismatch_details
    }
    BGV_CASE {
        uuid id PK
        uuid application_id FK
        string vendor_code
        string overall_status
        timestamp completed_at
    }
```

---

## 4. Pre-Onboarding Risk, Audit & JD Compliance Engine (`risk-audit-service`)

Before an employee ID is provisioned in `employee-master-service`, `risk-audit-service` executes a mandatory gate:
1. **JD Compliance Check**: Compares candidate's verified skills, years of experience, certifications, and education tier against the `JOB_REQUISITION` mandatory criteria. Produces a `jd_match_score` (0–100) and flags gaps.
2. **Risk & Conflict Audit**:
   - Duplicate PAN/UAN/Aadhaar check (prevents moonlighting or re-hiring of previously terminated/blacklisted individuals).
   - Non-compete / client cooling-off period check.
   - Sanction/debarment list check.
3. **Maker-Checker Gate**:
   - `LOW` risk + `jd_match_score >= 80` + `BGV = GREEN` -> Auto-approved.
   - `MEDIUM/HIGH` risk or `BGV = AMBER/RED` -> Requires **Maker** (HR Recruiter justification) + **Checker** (`ROLE_RISK_AUDITOR` sign-off) before `onboarding.cleared` event is emitted.

---

## 5. BGV Integration Service (`bgv-service`)
- **Vendor Adapter Pattern**: `BgvVendorAdapter` interface with implementations per external agency (e.g., AuthBridge, HireRight, FirstAdvantage).
- **Webhook Security**: Verifies HMAC-SHA256 signature (`X-BGV-Signature`) + timestamp replay window (`<= 5 min`) at the API Gateway/Service.
- **Report Granularity**: Tracks individual checks (`EDUCATION`, `EMPLOYMENT`, `CRIMINAL`, `ADDRESS`, `UAN_HISTORY`) independently. Each report PDF is downloaded, hashed (SHA-256), and stored in MinIO WORM vault; metadata + status are persisted in `hrms_bgv_db` and published to Kafka (`hrms.bgv.report.updated`).

---

## 6. Payroll & Statutory Compliance (`payroll-statutory-service`)
- **Employer & Employee Relationship**: Maps each `employee_id` to an `employer_entity_id` (e.g., `TCSL-IN`, `TCSL-US`) holding the legal **TAN**, **EPFO Establishment Code**, and **PAN**.
- **Monthly Payroll Pipeline**:
  1. Consumes approved attendance/LOP and shift allowances from `time-attendance-service` via Kafka/Dapr.
  2. Computes Earnings (Basic, HRA, Special Allowance, Variable) and Deductions (EPF 12%, Professional Tax, TDS under Old/New Regime, LWF).
  3. **EPFO ECR Generation**: Generates Electronic Challan-cum-Return (ECR) text/CSV format mapped to UAN.
  4. **Form 16 (Part A & Part B)**: Aggregates quarterly TDS (aligned with employer TAN & employee PAN), generates digitally signed PDFs in bulk via partitioned Kafka workers, and archives them in MinIO.


---

## 7. Time, Attendance, Leave & Offboarding / FnF (`time-attendance-service`, `employee-master-service`) — `[FR-08, FR-11, FR-12]`

- **Bench & Project Allocation**: `PROJECT_ALLOCATION` tracks `employee_id`, `client_code`, `project_code`, `allocation_type` (`BILLABLE`, `SHADOW`, `BENCH`, `INTERNAL`), `start_date`, `end_date`, and `client_bgv_cleared` flag.
- **Timesheets & Shift Allowances**: Daily/weekly timesheets submitted in Angular are approved by `ROLE_MANAGER`. Before monthly payroll cutoff, `time-attendance-service` emits `time.payroll.cutoff.summary` (LOP days, overtime hours, night-shift count) to Kafka.
- **Offboarding & FnF Workflow**:
  1. Employee submits resignation -> `offboarding_case` created with `last_working_day` (notice period rules).
  2. Parallel clearance tasks assigned to IT (laptop/VPN), Admin (ID badge), and Project Manager (KT handover).
  3. `payroll-statutory-service` computes FnF (salary payable, leave encashment, gratuity if `>= 5 yrs`, notice recovery) -> requires **Maker-Checker** approval (`FR-05`).
  4. On payout completion, `onboarding-docs-service` issues **Relieving Letter** and **Experience Letter** into MinIO WORM.

---

## 8. Transactional Outbox, Idempotency & DLQ (`NFR-05, NFR-09`)

Every domain microservice database includes two platform tables:
- **`outbox_events`**: `id (UUID PK)`, `aggregate_type`, `aggregate_id`, `event_type`, `payload (JSONB)`, `trace_id`, `created_at`, `published_at`. Written in the **same ACID transaction** as the business entity.
- **`processed_events`**: `event_id (UUID PK)`, `consumer_group`, `processed_at`. Checked before processing any Kafka message to guarantee **idempotency**.
- **DLQ Policy**: Dapr resiliency retries failed handlers 3 times with exponential backoff (`1s`, `5s`, `15s`) before routing to `<topic>.dlq`.

---

## 9. PII Encryption, WORM Vault & Immutable Audit (`FR-15, NFR-07, NFR-08`)

- **Field-Level PII Encryption**: Columns `pan_encrypted`, `aadhaar_encrypted`, `bank_account_encrypted`, and `ctc_encrypted` use **AES-256-GCM** with envelope encryption (DEK wrapped by HashiCorp Vault Transit KEK). Application logs use a custom Logback/SLF4J masker to redact PAN/Bank/Aadhaar patterns.
- **WORM Document Vault (`document_metadata`)**: Stores `doc_id`, `owner_id`, `doc_type` (`OFFER`, `JOINING`, `APPOINTMENT`, `NDA`, `BGV_REPORT`, `FORM16`), `minio_object_key`, `sha256_checksum`, `retention_until`, and `worm_locked (boolean)`.
- **Immutable Audit Store (`hrms_audit_db.audit_logs`)**: Append-only table (`REVOKE UPDATE, DELETE` at DB role level) capturing `audit_id`, `actor_id`, `actor_roles`, `service_name`, `action`, `entity_type`, `entity_id`, `diff_json`, `correlation_id`, and `created_at`.

---

## 10. Real Email Notification Trigger & Header Notification Feed Architecture (`FR-13`, `HRMS-905`)

Every user-initiated mutation across the portal triggers both an **in-app Header Notification Bar entry** and a **real email dispatch** through an asynchronous, fault-tolerant pipeline:

1. **Transactional Outbox Emission (Producer Microservices)**:
   - Any domain service executing a user change (e.g., `recruitment-service`, `risk-audit-service`, `bgv-service`, `onboarding-docs-service`, `employee-master-service`, `payroll-statutory-service`, `time-attendance-service`, `cache-management-service`, `user-iam-service`) commits the business mutation **and** inserts a row into its local `outbox_events` table in the same PostgreSQL ACID transaction.
   - Emitted `eventType` values include: `recruitment.requisition.created`, `recruitment.preonboarding.triggered`, `risk.decision.recorded`, `bgv.report.verified`, `onboarding.document.generated`, `employee.pii.unmasked`, `payroll.batch.completed`, `payroll.statutory.exported`, `payroll.tax_regime.updated`, `time.timesheet.status_changed`, `offboarding.fnf.updated`, `cache.policy.evicted`, `user.profile.updated`, `user.avatar.updated`.
2. **Kafka Event Backbone (`hrms.notifications.events`)**:
   - The Outbox Relay publishes the envelope via Dapr Pub/Sub (`pubsub.kafka`) to topic **`hrms.notifications.events`** (partitioned by `recipientEmployeeId`, with dead-letter topic `hrms.notifications.events.dlq` after 3 exponential-backoff retries).
   - Canonical event payload:
     ```json
     {
       "eventId": "uuid",
       "eventType": "onboarding.document.generated",
       "occurredAt": "2026-12-09T10:15:30Z",
       "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01",
       "actor": { "employeeId": "EMP-10031", "email": "divya.r@nexatech.in", "role": "ROLE_HR_OPS" },
       "recipient": { "employeeId": "EMP-10031", "email": "divya.r@nexatech.in" },
       "screenId": "SCR-08",
       "title": "Offer Letter PDF Generated",
       "summary": "Generated & downloaded Offer Letter PDF for Aarav Sharma (CAN-9012).",
       "templateCode": "HRMS_DOC_GENERATED_V1",
       "templateData": { "docType": "OFFER_LETTER", "candidateId": "CAN-9012", "batchId": "DOC-PKT-2026-303" }
     }
     ```
3. **Idempotent Consumption & Real Email Dispatch (`notification-pdf-service`)**:
   - `notification-pdf-service` checks `hrms_notif_db.processed_events` by `eventId` to guarantee at-most-once email delivery per event.
   - Checks user email opt-in preference (`emailNotificationsEnabled` synced from `user-iam-service`).
   - Renders the Thymeleaf/Handlebars HTML + plain-text email template while **redacting raw PII** (never embedding full PAN, Aadhaar, Bank Account, or CTC figures in email subjects or bodies per DPDP Act / `NFR-07`).
   - Dispatches the email via **SMTP / AWS SES / SendGrid** (`JavaMailSender` / SES `SendEmail` API) and records the outcome (`QUEUED` -> `DISPATCHED` / `FAILED`) along with provider `messageId` in **`hrms_notif_db.notification_log`** (`id`, `event_id`, `recipient_emp_id`, `recipient_email`, `screen_id`, `title`, `message`, `email_status`, `email_message_id`, `read_flag`, `created_at`).
4. **Real-Time Header Notification Feed (`SSE / WebSocket`)**:
   - Immediately after persisting `notification_log`, `notification-pdf-service` publishes the notification DTO to an in-app stream endpoint exposed via API Gateway: **`GET /api/v1/notifications/stream`** (Server-Sent Events / WebSocket fallback).
   - Angular's `NotificationStore` appends the incoming notification to the top-right **Header Notification Bar**, increments the unread badge, updates the email dispatch status pill (`DISPATCHED -> <recipient>`), and supports `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{id}/read`, and `POST /api/v1/notifications/read-all`.
