# 05 — JIRA Epics & User Stories (MVP & Production Scope)

**Last Updated:** 2026-12-29

> **Estimation Scale**: Fibonacci Story Points (`1, 2, 3, 5, 8, 13`).
> **MVP Scope**: Epics `HRMS-E1` through `HRMS-E8` (core stories marked `[MVP]`), plus `HRMS-E9` (UI Prototype E2E Audit Fixes, PDF Generation, UX Shell, Full-Stack Alignment & Notification Rollout). Every story traces to `FR-01..FR-15` and `NFR-01..NFR-12`.
> **E2E Issue Ticket Cross-Reference**: All live Podman & `/browser` E2E defects (`ISSUE-001`, `ISSUE-002`, `ISSUE-005`–`ISSUE-018`) and their corresponding Jira issue tickets (`HRMS-E2E-001`–`HRMS-E2E-018`, mapped to `HRMS-901..HRMS-912`) are tracked in [`docs/E2E_OPEN_ISSUES.md`](./E2E_OPEN_ISSUES.md) and [`docs/JIRA_E2E_ISSUE_TICKETS.md`](./JIRA_E2E_ISSUE_TICKETS.md).

---

## Epic `HRMS-E1`: Platform Foundation, API Gateway & Dapr Mesh
- **Goal**: Establish JDK 25 + Spring Boot 4.0.2 baseline, Spring Cloud API Gateway, Dapr sidecar mesh, Kafka, MinIO, Vault, and Observability.
- **Stories**:
  - `HRMS-101 [MVP]` **(5 pts)** `[NFR-01, NFR-12]`: Scaffold Spring Boot 4.0.2 + JDK 25 parent BOM with Virtual Threads enabled and Testcontainers suite.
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

---

## Epic `HRMS-E9`: UI Prototype E2E Audit Fixes, PDF Generation, UX Shell & Notification Rollout
- **Goal**: Roll out all validated fixes and UX enhancements discovered during the 2026-12-09 end-to-end audit of `docs/ui-prototype/` (`AUD-01..AUD-09` and `R1..R4`) and subsequent live full-stack E2E reviews (`HRMS-909..HRMS-912`, `ISSUE-001..ISSUE-018`) into the Angular 19+ portal and supporting Spring Boot microservices (`onboarding-docs-service`, `notification-pdf-service`, `user-iam-service`, `api-gateway`, `employee-master-service`, `payroll-statutory-service`, `time-attendance-service`, `cache-management-service`, `audit-log-service`, `recruitment-service`, `risk-audit-service`).
- **Stories**:
  - `HRMS-901 [MVP]` **(5 pts)** `[FR-07, FR-13, NFR-08]`: **Offer Letter & Appointment Letter PDF Generation & Browser Download**
    - **Target Services/Components**: `OnboardingDocsScreenComponent` (`SCR-08`, `/onboarding/documents`), `onboarding-docs-service`, `notification-pdf-service`, `GET /api/v1/onboarding/documents/{docId}/pdf?type=OFFER|APPOINTMENT`, `POST /api/v1/onboarding/documents/generate`.
    - **Acceptance Criteria**:
      - Add `"APPOINTMENT_LETTER"` to `docTypes` in `POST /api/v1/onboarding/documents/generate`.
      - Provide one-click **Generate & Download Offer Letter PDF** (`#btn-generate-offer-pdf`) and **Generate & Download Appointment Letter PDF** (`#btn-generate-appointment-pdf`) actions plus per-batch row PDF download buttons.
      - Generated `.pdf` streams (`application/pdf`, `%PDF-1.4` / OpenPDF A4 portrait) validate against `X-Content-Sha256` from WORM vault, download non-empty files directly in-browser, log to `audit-log-service`, and emit `onboarding.document.generated` to `hrms.notifications.events`.
  - `HRMS-902 [MVP]` **(3 pts)** `[FR-02]`: **Clean Login Screen (`HRMS Portal — Complete HR Solution`) & IT/Product Multi-Role Login**
    - **Target Services/Components**: `LoginScreenComponent` (`SCR-01`, `/login`), Keycloak realm `hrms-enterprise`, `user-iam-service`.
    - **Acceptance Criteria**:
      - Login screen and HTML `<title>` display clean branding **`HRMS Portal — Complete HR Solution`** with zero internal/technical tags (`FR-02`, `SCR-01`, `ROLE_*`, `ENTERPRISE v2.4`, `Prototype Validator`, or company entity strings).
      - Support SSO login across Employee (`ROLE_EMPLOYEE`), HR (`ROLE_HR_OPS`, `ROLE_HR_RECRUITER`, `ROLE_HR_HEAD`), Admin (`ROLE_SUPER_ADMIN`), Finance (`ROLE_FINANCE`), and general IT/product software company roles (`ROLE_MANAGER`, `ROLE_PRODUCT_MANAGER`, `ROLE_VP_HEAD`, `ROLE_RISK_AUDITOR`).
  - `HRMS-903 [MVP]` **(5 pts)** `[FR-02, NFR-07]`: **Header Profile Dropdown (Details, Manage Account, Change Photo, Sign Out) & Bottom-Left Sidebar Cleanup**
    - **Target Services/Components**: `AppShellComponent`, `UserProfileStore`, `user-iam-service` (`PATCH /api/v1/users/me/profile`, `PUT /api/v1/iam/me`, `POST /api/v1/users/me/avatar`), MinIO avatar bucket.
    - **Acceptance Criteria**:
      - Remove logged-in user details and validator toggle from the bottom-left corner of `<aside>` sidebar and remove standalone `Sign Out` button from `<header>`.
      - Add top-right header Profile Dropdown (`#profile-menu-trigger` / `#profile-dropdown-menu`) containing in order: (1) User details (avatar, name, role, employee ID, email, department/entity), (2) **Manage Account** modal, (3) **Change Photo** modal (enforcing `image/png`, `image/jpeg`, `image/webp` and `<= 2 MB` client + server validation, updating the logged-in user's individual avatar), and (4) **Sign Out** as the last item.
      - Persist profile/avatar updates via `user-iam-service`, populate `department` (`DEF-007`) and `avatarUrl` in `GET /api/v1/iam/me`, and emit `user.profile.updated` / `user.avatar.updated` to `hrms.notifications.events`.
  - `HRMS-904 [MVP]` **(5 pts)** `[FR-01, FR-02]`: **Role-Restricted Header Role Switcher & Default Icon-Only Sidebar with Hover Tooltips + Top Screen Heading**
    - **Target Services/Components**: `AppShellComponent`, `rbacGuard`, `HasRoleDirective`, `UserProfileStore`.
    - **Acceptance Criteria**:
      - Render the header Role Switcher (`#header-role-container` / `#header-role-select`) **only** when the authenticated JWT holds `ROLE_SUPER_ADMIN`, `ROLE_HR_HEAD`, or `ROLE_VP_HEAD`; omit completely from the DOM for all other roles (`ROLE_EMPLOYEE`, `ROLE_FINANCE`, `ROLE_HR_OPS`, `ROLE_HR_RECRUITER`, `ROLE_MANAGER`, `ROLE_PRODUCT_MANAGER`, `ROLE_RISK_AUDITOR`), while enforcing true JWT RBAC on the API Gateway.
      - Switching view role updates visible sidebar items and automatically redirects to the target role's landing route if the active screen is unauthorized (`AUD-07`).
      - Default `<aside>` sidebar to collapsed icon-only navigation (`w-16`, `sidebarExpanded = false`) with unclipped fixed floating hover tooltips (`role="tooltip"`), and render the active screen's exact title as the single top `<h1 id="screen-heading">` in `<main>`.
  - `HRMS-905 [MVP]` **(8 pts)** `[FR-13, NFR-05, NFR-07]`: **Header Notification Bar & Real Email Notification Trigger (`hrms.notifications.events`)**
    - **Target Services/Components**: `AppShellComponent` (`#header-notification-bar`, `#notif-bell-btn`, `#notif-popover`), `NotificationStore`, domain Outbox relays, Kafka topic `hrms.notifications.events`, `notification-pdf-service` (`hrms_notif_db.notification_log`), SMTP / AWS SES, SSE/WebSocket `/api/v1/notifications/stream`.
    - **Acceptance Criteria**:
      - User-triggered domain changes commit an `outbox_events` row atomically and publish to Kafka topic `hrms.notifications.events`.
      - `notification-pdf-service` consumes events idempotently (`processed_events`), renders DPDP-redacted email templates (no raw PAN/Aadhaar/Bank/CTC in subject or body), dispatches real emails via SMTP/SES (`DISPATCHED` / `FAILED` -> DLQ), persists to `notification_log`, and pushes real-time events over `/api/v1/notifications/stream`.
      - Angular header notification bar displays live unread badge, latest change summary, email dispatch status pill, and popover with `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{id}/read`, and `POST /api/v1/notifications/read-all` (`mark-all-read`).
  - `HRMS-906 [MVP]` **(5 pts)** `[FR-04..FR-15]`: **Prototype E2E Audit Fixes — Unified Schemas, Modal Contracts & Non-Stubbed Exports (`AUD-01..AUD-09`)**
    - **Target Services/Components**: `MakerCheckerModalComponent`, `PiiMaskedFieldComponent`, `RiskAuditScreenComponent` (`SCR-06`), `BgvScreenComponent` (`SCR-07`), `PayrollScreenComponent` (`SCR-10`, `SCR-11`), `TimeAttendanceScreenComponent` (`SCR-12`), `OffboardingFnfScreenComponent` (`SCR-13`), `AdminOpsScreenComponent` (`SCR-14`, `SCR-15`).
    - **Acceptance Criteria**:
      - Normalize Maker-Checker modal (`AUD-01`) and PII unmask modal (`AUD-02`) contracts to accept typed options objects with remarks prefill and callbacks.
      - Resolve actor email/role from authenticated user store (`AUD-03`) and enforce strict role matching in `hasRole` (`AUD-04`).
      - Align DTO schemas across Risk, BGV, Onboarding Batches, Employees, Payroll, Timesheets, Offboarding FnF, Cache, and Audit Logs (`AUD-05`, `AUD-06`), retain search input focus in Audit Log filter (`SCR-15`), and replace all stubbed export buttons with real file downloads (`BGV Report PDF`, `Form 16 PDF`, `EPFO ECR .txt`, `Audit Log .csv`) (`AUD-09`).
  - `HRMS-907 [MVP]` **(3 pts)** `[FR-02, FR-08, FR-09]`: **Unified Brand Entities & 10-Role IT/Product Matrix Alignment across Angular & Microservices**
    - **Target Services/Components**: Keycloak realm `hrms-enterprise`, `api-gateway`, `user-iam-service`, `payroll-statutory-service`, `onboarding-docs-service`, Angular `UserProfileStore` / `app.routes.ts`.
    - **Acceptance Criteria**:
      - Align Keycloak realm roles, API Gateway RBAC filters, and Angular route guards on the canonical 10-role IT/product matrix (`ROLE_EMPLOYEE`, `ROLE_MANAGER`, `ROLE_PRODUCT_MANAGER`, `ROLE_HR_OPS`, `ROLE_HR_RECRUITER`, `ROLE_HR_HEAD`, `ROLE_FINANCE`, `ROLE_RISK_AUDITOR`, `ROLE_VP_HEAD`, `ROLE_SUPER_ADMIN`), mapping legacy `ROLE_PAYROLL_ADMIN` claims to `ROLE_FINANCE`.
      - Standardize employer legal entities (`ENT-01` NexaTech Cloud Systems Pvt. Ltd., `ENT-02` NexaTech Digital Solutions LLP) across backend seed data, PDF templates, and Angular demo fallbacks (`AUD-08`).
  - `HRMS-908 [MVP]` **(5 pts)** `[FR-03, FR-07, FR-12, FR-13]`: **Full-Stack Alignment for Candidate ATS (`SCR-05`), Offboarding & FnF (`SCR-13`), Profile Persistence, and Gateway Routes**
    - **Target Services/Components**: `api-gateway` (`application-podman.yml`), `user-iam-service` (`PUT /api/v1/iam/me`, `POST /api/v1/iam/me/avatar`), `recruitment-service` (`GET /api/v1/recruitment/applications`), `employee-master-service` (`OffboardingController`: `/api/v1/offboarding/**`), `notification-pdf-service` (`PATCH /api/v1/notifications/{id}/read`, `POST /api/v1/notifications/mark-all-read`), Angular `RecruitmentScreenComponent` (`SCR-05`), `OffboardingFnfScreenComponent` (`SCR-13`), `HrmsApiService`, and `app.routes.ts`.
    - **Acceptance Criteria**:
      - `api-gateway` Podman profile routes `/api/v1/notifications/**`, `/api/v1/time/**`, and `/api/v1/offboarding/**` alongside all core domain routes.
      - `user-iam-service` persists `department`, `designation`, and `avatarUrl` via `PUT /api/v1/iam/me` and `POST /api/v1/iam/me/avatar`.
      - `recruitment-service` exposes `GET /api/v1/recruitment/applications` and Angular `SCR-04`/`SCR-05` supports Candidate ATS listing and triggering Pre-Onboarding & BGV.
      - `employee-master-service` exposes `/api/v1/offboarding/cases`, `/api/v1/offboarding/resignations`, and `/api/v1/offboarding/cases/{caseId}/fnf-decision`, wired to `OffboardingFnfScreenComponent` (`/offboarding/fnf`, `SCR-13`).
      - `notification-pdf-service` tracks `readFlag`/`readAt` and exposes `PATCH /api/v1/notifications/{id}/read` and `POST /api/v1/notifications/mark-all-read`.
  - `HRMS-909 [MVP]` **(2 pts)** `[FR-02, NFR-07]`: **Restrict Quick-Login Bypass Strictly to Local Dev Hosts / Non-Production Builds**
    - **Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` (see `HRMS-E2E-009`, `HRMS-E2E-017`)
    - **Target Services/Components**: `LoginScreenComponent` (`SCR-01`, `/login`), `KeycloakAuthService`, `UserProfileStore`, `environment.ts` / `environment.prod.ts`, `angular.json`.
    - **Gap**: `QUICK LOGIN (LOCAL DEV / UI VALIDATION)` must not be exposed on non-local/production domains (`01-frontend-requirement-and-ux-spec.md`), and live Keycloak SSO + `/api/v1/iam/me` requires authenticated Keycloak credentials.
    - **Acceptance Criteria**:
      - Hide Quick-Login controls on production builds (`environment.enableQuickLogin = false`) and on non-local hostnames (anything other than `localhost` / `127.0.0.1`), and guard demo-role `sessionStorage` hydration behind `environment.enableQuickLogin`.
  - `HRMS-910 [MVP]` **(1 pt)** `[FR-01]`: **Fix `/admin/ops` Shell Header Fallback Mismatch**
    - **Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` (see `HRMS-E2E-009`)
    - **Target Services/Components**: `AppShellComponent` (`activeNav`).
    - **Gap**: Navigating to `/admin/ops` rendered fallback header `SCR-03 / Command Center` instead of `SCR-14 / SCR-15` Cache & Audit Operations.
    - **Acceptance Criteria**:
      - `/admin/ops` renders `SCR-14 / SCR-15` and `Cache & Audit Operations` in both the topbar breadcrumb and `<h1 id="screen-heading">`.
  - `HRMS-911 [MVP]` **(3 pts)** `[FR-02, FR-08, FR-12]`: **Enforce Employee (`ROLE_EMPLOYEE`) RBAC Scoping on Directory PII, Offboarding FnF, Payroll Console & Timesheets**
    - **Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` (see `HRMS-E2E-010`, `HRMS-E2E-011`)
    - **Target Services/Components**: `EmployeeMasterScreenComponent` (`/employees/directory`), `OffboardingFnfScreenComponent` (`/offboarding/fnf`), `app.routes.ts` (`/payroll/console`), `SecurityConfig`, `EmployeeController`, `OffboardingController`, `PayrollController`, `TimesheetController`.
    - **Gap**: `ROLE_EMPLOYEE` could enter another employee's ID in `/employees/directory` and trigger `Unmask PAN`, `/offboarding/fnf` rendered the `Checker remarks` input and other employees' FnF cases (`OFF-401`) to `ROLE_EMPLOYEE`, `/payroll/console` permitted `ROLE_EMPLOYEE` / `ROLE_MANAGER`, and Gateway/downstream controllers lacked self-scoping guards.
    - **Acceptance Criteria**:
      - Lock `/employees/directory` lookup to the logged-in employee's own `employeeId` when the user only holds `ROLE_EMPLOYEE` (hide arbitrary search & other-employee PII unmask in UI, Gateway, and `EmployeeController`).
      - Gate `Checker remarks` input to Finance/Payroll/HR Head/Super Admin roles and filter `/offboarding/fnf` cases to the logged-in employee's own `employeeId` for `ROLE_EMPLOYEE` in UI and `OffboardingController`.
      - Restrict `/payroll/console` route and `POST /api/v1/payroll/batches/run`, `GET /api/v1/payroll/ecr/**` to Payroll/Finance/HR Head/Super Admin roles, and self-scope `/api/v1/payroll/my-payslips` and `/api/v1/time/timesheets` for `ROLE_EMPLOYEE`.
  - `HRMS-912 [MVP]` **(3 pts)** `[FR-08, FR-09, FR-11]`: **Fix Demo-Mode Data Filtering, Refresh Persistence & Reachable HTTP Error Surfacing Across Employee, Payroll, Timesheets, and Recruitment**
    - **Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` (see `HRMS-E2E-010`, `HRMS-E2E-014`)
    - **Target Services/Components**: `EmployeeMasterScreenComponent`, `PayrollScreenComponent`, `TimeAttendanceScreenComponent`, `RecruitmentScreenComponent`, `AdminOpsScreenComponent`, `BgvScreenComponent`, `OffboardingFnfScreenComponent`, `OnboardingDocsScreenComponent`, `RiskAuditScreenComponent`.
    - **Gap**: Static demo fallbacks ignored queried `employeeId` (`Arjun Mehta` shown for `EMP-3088`), ignored queried `year` (`2026` payslips shown for `2025`), showed other employees' timesheet rows, wiped locally submitted demo items on `Refresh`, and masked reachable `403`/`404`/`400`/`500` HTTP errors as offline `DEMO DATA`.
    - **Acceptance Criteria**:
      - Match demo employee profile to queried `employeeId` / logged-in user; filter demo payslips by requested `year`; scope demo timesheets to the logged-in employee; preserve locally submitted demo items on `Refresh`.
      - Trigger `DEMO DATA (BACKEND OFFLINE)` fallback only on connectivity/gateway outages (`0`, `502`, `503`, `504`), surfacing real `HTTP 4xx/5xx` error banners on reachable backend errors.
