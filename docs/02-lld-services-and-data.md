# 02 — Low-Level Design (LLD): Services, Data, Cache JAR & IAM

## 1. Centralized Redis Cache Service & `hrms-cache-starter.jar`

To avoid duplicated Redis boilerplate, inconsistent key naming, and stale data across 10+ microservices, caching is split into two cooperating components:

### 1.1 `cache-management-service` (Standalone Spring Boot 4.2.0 Service)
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

### 2.2 RBAC & Fine-Grained Authorization Matrix

| Role | Scope | Key Permissions |
| :--- | :--- | :--- |
| `ROLE_EMPLOYEE` | Self | View own profile, payslips, Form 16, apply leave, submit timesheets, download letters |
| `ROLE_MANAGER` | Direct/Project Reports | Approve leave/timesheets, view team allocation, initiate project release |
| `ROLE_HR_RECRUITER` | Requisitions | Create JD, manage candidates, trigger pre-onboarding check, initiate BGV |
| `ROLE_RISK_AUDITOR` | Pre-Onboarding & Audit | Review JD-vs-Profile mismatch, approve/reject Risk & BGV exceptions (Maker-Checker) |
| `ROLE_HR_OPS` | Onboarding & Master | Generate Offer/Joining letters, activate employee ID, manage contracts/NDA |
| `ROLE_PAYROLL_ADMIN` | Payroll & Statutory | Configure salary structures, run payroll batch, generate EPFO ECR & Form 16 (Checker required for payout) |
| `ROLE_SUPER_ADMIN` | Platform | Manage Keycloak federation, cache policies, system config (no direct salary/PII edit without audit) |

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
- **WORM Document Vault (`document_metadata`)**: Stores `doc_id`, `owner_id`, `doc_type` (`OFFER`, `JOINING`, `NDA`, `BGV_REPORT`, `FORM16`), `minio_object_key`, `sha256_checksum`, `retention_until`, and `worm_locked (boolean)`.
- **Immutable Audit Store (`hrms_audit_db.audit_logs`)**: Append-only table (`REVOKE UPDATE, DELETE` at DB role level) capturing `audit_id`, `actor_id`, `actor_roles`, `service_name`, `action`, `entity_type`, `entity_id`, `diff_json`, `correlation_id`, and `created_at`.
