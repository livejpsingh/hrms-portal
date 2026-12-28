# HRMS Portal — Jira E2E Issue Tickets Log

**Last Updated:** 2026-12-29

**Project Key:** `HRMS`  
**Active Branch:** `feature/ui-prototype-fullstack-sync`  
**Epic Mapping:** [`HRMS-E1`..`HRMS-E9` in `docs/05-jira-epics-and-stories.md`](./05-jira-epics-and-stories.md)  
**Issue Tracker Reference:** [`docs/E2E_OPEN_ISSUES.md`](./E2E_OPEN_ISSUES.md) | [`docs/MANUAL_E2E_TESTING_REPORT.md`](./MANUAL_E2E_TESTING_REPORT.md)

> **Workflow State Notice**: Every ticket below has **Creation Metadata**, **Root Cause**, **Linked Files**, **Implemented Fix**, and **Acceptance Criteria** recorded. All tickets are currently in **`IN REVIEW / PENDING E2E VERIFICATION`** and are ready to transition to **`CLOSED`** once the rebuilt Podman environment passes live `/browser` E2E and non-functional verification.

---

## Ticket Index

| Ticket ID | Mapped Issue | Mapped Story / Epic | Summary | Priority | Status |
|---|---|---|---|---|---|
| `HRMS-E2E-001` | `ISSUE-001` (`DEF-006`) | `HRMS-101`, `HRMS-401..802` | Microservices Startup DDL (`update`), Actuator Probes & Idempotent Seeders | Blocker | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-002` | `ISSUE-002` | `HRMS-102`, `HRMS-908` | API Gateway Podman Hostnames, Route Predicates, CORS `X-Idempotency-Key` & `KeyResolver` | Blocker | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-005` | `ISSUE-005` | `HRMS-301`, `HRMS-304` | OIDC Reload / Direct-URL Persistence (`authGuard`) & RP-Initiated Logout (`id_token_hint`) | Critical | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-006` | `ISSUE-006` (`DEF-007`) | `HRMS-303`, `HRMS-903` | `/api/v1/iam/me` Department/Entity Resolution & Email Fallback in `IamController` | Major | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-007` | `ISSUE-007` | `HRMS-801`, `HRMS-906` | Time & Attendance UI Contract, Field Aliases & `approverId` Normalization | Critical | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-008` | `ISSUE-008` | `HRMS-401`, `HRMS-601`, `HRMS-901` | Onboarding Docs List API (`GET /api/v1/onboarding/documents`) & JD `mandatorySkills` | Critical | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-009` | `ISSUE-009` | `HRMS-904`, `HRMS-910` | `/admin/ops` Shell Header Fallback (`SCR-14 / SCR-15`) & `HasRoleDirective` Reactivity | Major | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-010` | `ISSUE-010` | `HRMS-911`, `HRMS-912` | Employee RBAC Scoping (Directory PII & FnF) + Demo Filtering & Reachable HTTP Errors | Critical | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-011` | `ISSUE-011` | `HRMS-907`, `HRMS-911` | `/payroll/console` Route, Gateway & Controller Method/Self-Scoping RBAC | Blocker | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-012` | `ISSUE-012` | `HRMS-905`, `HRMS-908` | `NotificationStore` Live Backend Hydration, Read/Mark-All-Read & Reset | Critical | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-013` | `ISSUE-013` | `HRMS-802`, `HRMS-906` | `AuditLog` DTO Normalization & Live Audit Event Emission (`PII_UNMASK`, Docs, Risk) | Critical | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-014` | `ISSUE-014` | `HRMS-701`, `HRMS-907`, `HRMS-912` | `PayrollScreenComponent` `employeeId` Query, `PayrollDataSeeder` & `ENT-01` Alignment | Critical | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-015` | `ISSUE-015` | `HRMS-202`, `HRMS-906` | `AdminOpsScreenComponent` Cache RBAC, Split Demo Flags & `EvictResponse`/`CachePolicy` DTOs | Major | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-016` | `ISSUE-016` | `HRMS-903`, `HRMS-904`, `HRMS-908` | `AppShellComponent` Profile Persistence (`PUT /api/v1/iam/me`), Role-Switch Redirect & Sign-Out | Major | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-017` | `ISSUE-017` | `HRMS-902`, `HRMS-909` | `LoginScreenComponent` Quick-Login Production Build & Host Exposure Guard | Critical | `IN REVIEW / PENDING E2E VERIFICATION` |
| `HRMS-E2E-018` | `ISSUE-018` | `HRMS-101`, `HRMS-602`, `HRMS-802` | `infra/compose.yaml` `AUDIT_LOG_SERVICE_URL`, Keycloak URIs & MinIO S3 Vars | Critical | `IN REVIEW / PENDING E2E VERIFICATION` |

---

## Detailed Ticket Records

### `HRMS-E2E-001`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-001` (`DEF-006`) | **Mapped Stories:** `HRMS-101`, `HRMS-401`–`HRMS-802`
  - **Type:** Bug | **Priority:** Blocker | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-01 (updated 2026-12-14) | **Environment:** Podman Compose (`apps` profile + standalone services)
- **Root Cause:** Downstream microservices failed startup or served empty tables because `spring.jpa.hibernate.ddl-auto` was fixed to `validate`, `recruitment-service` lacked Actuator probes, and no idempotent baseline seeders existed across the 11 microservice databases.
- **Linked Files:**
  - `backend/*/src/main/resources/application.yml` (all 11 services)
  - `backend/*/src/main/java/com/enterprise/hrms/*/config/*DataSeeder.java` (11 seeders: `AuditDataSeeder`, `BgvDataSeeder`, `CacheDataSeeder`, `EmployeeDataSeeder`, `IamDataSeeder`, `NotificationDataSeeder`, `OnboardingDataSeeder`, `PayrollDataSeeder`, `RecruitmentDataSeeder`, `RiskAuditDataSeeder`, `TimeDataSeeder`)
- **Resolution Implemented:** Defaulted `ddl-auto` to `${SPRING_JPA_HIBERNATE_DDL_AUTO:update}`, added Actuator probes to `recruitment-service`, and added idempotent startup seeders for all 11 services.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] All 11 backend microservices report `UP` on `/actuator/health` inside Podman.
  - [ ] Live UI screens load seeded records from Postgres without falling back to `DEMO DATA (BACKEND OFFLINE)`.

### `HRMS-E2E-002`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-002` | **Mapped Stories:** `HRMS-102`, `HRMS-908`
  - **Type:** Bug | **Priority:** Blocker | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-13 | **Environment:** `hrms-api-gateway` (`8081`)
- **Root Cause:** `application-podman.yml` used `hrms-*` hostnames instead of Compose service names (`recruitment-service`, etc.) and omitted `/api/v1/admin/cache/**` and `/api/v1/risk/**` predicates; `application.yml` omitted Dapr routes for `admin/cache`, `risk`, and `offboarding`; `SecurityConfig` omitted `X-Idempotency-Key` in CORS allowed headers; and `userOrIpKeyResolver` could throw/emit null on null `Principal.getName()`.
- **Linked Files:**
  - `backend/api-gateway/src/main/resources/application-podman.yml`
  - `backend/api-gateway/src/main/resources/application.yml`
  - `backend/api-gateway/src/main/java/com/enterprise/hrms/gateway/config/SecurityConfig.java`
  - `backend/api-gateway/src/main/java/com/enterprise/hrms/gateway/ApiGatewayApplication.java`
- **Resolution Implemented:** Aligned Podman service URIs and path predicates, added missing Dapr routes, added `X-Idempotency-Key` CORS header, and used `Mono.justOrEmpty(principal.getName())` in `userOrIpKeyResolver()`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] All `/api/v1/**` calls from Angular SPA route cleanly through `http://localhost:8081` with zero `404`/`502`/`503`/CORS preflight errors.

### `HRMS-E2E-005`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-005` | **Mapped Stories:** `HRMS-301`, `HRMS-304`
  - **Type:** Bug | **Priority:** Critical | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-13 | **Environment:** Angular SPA + Keycloak `hrms-enterprise`
- **Root Cause:** `KeycloakAuthService` held tokens only in memory and relied on a broken iframe refresh; `authGuard` was synchronous and did not restore session or load `UserProfileStore` on page reload/direct URL entry; and `logout()` omitted `id_token_hint`.
- **Linked Files:**
  - `frontend/src/app/core/auth/keycloak-auth.service.ts`
  - `frontend/src/app/core/auth/auth.guard.ts`
- **Resolution Implemented:** Added tab-scoped `OIDC_SESSION_KEY` persistence/restoration in `sessionStorage` (cleared on logout), async `authGuard` with `silentRefresh()` + `userStore.loadProfile()` + `sessionTimeout.start()`, and `id_token_hint` on Keycloak RP-initiated logout.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] Full-page reload (`F5`) and direct URL navigation on protected routes preserve the authenticated session for both Admin and Employee.
  - [ ] Sign Out terminates the Keycloak SSO session and protects subsequent access to authenticated routes.

### `HRMS-E2E-006`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-006` (`DEF-007`) | **Mapped Stories:** `HRMS-303`, `HRMS-903`
  - **Type:** Bug | **Priority:** Major | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-01 (updated 2026-12-14) | **Environment:** `user-iam-service` + Angular `UserProfileStore`
- **Root Cause:** `IamController.findProfile()` returned an empty `Optional` on `findByUserId()` without falling back to `findByEmail()`; `IamDataSeeder` did not backfill blank `department`/`designation` fields; and `UserProfileStore` displayed raw `ENT-01` instead of legal entity name.
- **Linked Files:**
  - `backend/user-iam-service/src/main/java/com/enterprise/hrms/iam/controller/IamController.java`
  - `backend/user-iam-service/src/main/java/com/enterprise/hrms/iam/config/IamDataSeeder.java`
  - `frontend/src/app/core/state/user-profile.store.ts`
- **Resolution Implemented:** Fixed `findProfile()` email fallback, added `IamDataSeeder` backfill, and added `EMPLOYER_ENTITY_NAMES` lookup (`ENT-01`, `ENT-02`) in `UserProfileStore`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] `/api/v1/iam/me` returns non-blank `department`, `designation`, `employeeId`, and `employerEntityId` for both `admin@hrms.local` and `employee@hrms.local`.
  - [ ] `/dashboard/user` and header profile dropdown display full department and legal entity name.

### `HRMS-E2E-007`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-007` | **Mapped Stories:** `HRMS-801`, `HRMS-906`
  - **Type:** Bug | **Priority:** Critical | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-13 | **Environment:** `time-attendance-service` + Angular `SCR-12`
- **Root Cause:** `TimesheetController` lacked `POST /timesheets`, required `employeeId` on `GET /timesheets`, rejected blank `approverId` on approve, and `TimesheetEntry` serialized `weekStart` / `approvalStatus` without `weekStartDate` / `status` / `leaveDays` / `remarks`.
- **Linked Files:**
  - `backend/time-attendance-service/src/main/java/com/enterprise/hrms/timeattendance/controller/TimesheetController.java`
  - `backend/time-attendance-service/src/main/java/com/enterprise/hrms/timeattendance/entity/TimesheetEntry.java`
  - `backend/time-attendance-service/src/main/java/com/enterprise/hrms/timeattendance/repository/TimesheetEntryRepository.java`
  - `backend/time-attendance-service/src/test/java/com/enterprise/hrms/timeattendance/controller/TimesheetControllerTest.java`
  - `frontend/src/app/features/hrms-api.service.ts`
  - `frontend/src/app/screens/time-attendance-screen/time-attendance-screen.component.ts`
- **Resolution Implemented:** Added `POST /api/v1/time/timesheets` (`UiSubmitTimesheetRequest`), optional `employeeId` on `GET /timesheets`, `ApproveTimesheetRequest` default `approverId` + remarks persistence, `@JsonGetter` field aliases on `TimesheetEntry`, and `HrmsApiService.normalizeTimesheet()`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] Employee submits timesheet and sees persisted row after reload.
  - [ ] Admin/Manager sees `PENDING_MANAGER` / `SUBMITTED` queue and approves/rejects live without `400`/`404`.

### `HRMS-E2E-008`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-008` | **Mapped Stories:** `HRMS-401`, `HRMS-601`, `HRMS-901`
  - **Type:** Bug | **Priority:** Critical | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-13 | **Environment:** `onboarding-docs-service`, `recruitment-service` + Angular `SCR-04`/`SCR-08`
- **Root Cause:** `OnboardingDocsController` had no `GET /api/v1/onboarding/documents` list endpoint, `OnboardingDocsScreenComponent` showed hardcoded `DEMO_BATCHES`, and `JobRequisition` lacked `mandatorySkills: List<String>` JSON serialization.
- **Linked Files:**
  - `backend/onboarding-docs-service/src/main/java/com/enterprise/hrms/onboardingdocs/controller/OnboardingDocsController.java`
  - `backend/onboarding-docs-service/src/main/java/com/enterprise/hrms/onboardingdocs/service/OnboardingDocsService.java`
  - `backend/onboarding-docs-service/src/main/java/com/enterprise/hrms/onboardingdocs/repository/LegalDocumentRepository.java`
  - `backend/recruitment-service/src/main/java/com/enterprise/hrms/recruitment/entity/JobRequisition.java`
  - `frontend/src/app/features/hrms-api.service.ts`
  - `frontend/src/app/screens/onboarding-docs-screen/onboarding-docs-screen.component.ts`
- **Resolution Implemented:** Added `GET /api/v1/onboarding/documents` (optional `applicationId`), wired `OnboardingDocsScreenComponent.ngOnInit()`, and added `@JsonGetter("mandatorySkills")` to `JobRequisition`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] `/onboarding/documents` loads live batches from `onboarding-docs-service` and persists newly generated packets across refresh.
  - [ ] `/recruitment/jds` renders `mandatorySkills` tags from live `recruitment-service` requisitions.

### `HRMS-E2E-009`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-009` | **Mapped Stories:** `HRMS-904`, `HRMS-910`
  - **Type:** Bug | **Priority:** Major | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-13 | **Environment:** Angular `AppShellComponent`, `HasRoleDirective`
- **Root Cause:** `NAV_ITEMS` lacked `/admin/ops`, causing `activeNav` to fall back to `SCR-03 / Command Center`; `HasRoleDirective` subscribed to `userStore.roles()` instead of `userStore.effectiveRoles()`.
- **Linked Files:**
  - `frontend/src/app/shared/components/app-shell/app-shell.component.ts`
  - `frontend/src/app/shared/directives/has-role.directive.ts`
- **Resolution Implemented:** Added explicit `/admin/ops` branch in `AppShellComponent.activeNav` returning `SCR-14 / SCR-15` (`Cache & Audit Operations`) and updated `HasRoleDirective` to read `this.userStore.effectiveRoles()`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] `/admin/ops` renders `SCR-14 / SCR-15` and `Cache & Audit Operations` in the header and `<h1 id="screen-heading">`.
  - [ ] Switching preview role in the header dynamically updates `*appHasRole`-gated page sections.

### `HRMS-E2E-010`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-010` | **Mapped Stories:** `HRMS-911`, `HRMS-912`
  - **Type:** Bug | **Priority:** Critical | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-13 | **Environment:** Angular `SCR-09`, `SCR-13`, `SCR-10/11`, `SCR-12`, `SCR-04/05` + `employee-master-service`
- **Root Cause:** `ROLE_EMPLOYEE` could search other employees and unmask PII in `/employees/directory` and view/remark on other employees' FnF cases in `/offboarding/fnf`; demo fallbacks ignored `employeeId`/`year` filters and clobbered local items; and reachable `4xx/5xx` errors were masked as offline demo mode.
- **Linked Files:**
  - `frontend/src/app/screens/employee-master-screen/employee-master-screen.component.ts`
  - `frontend/src/app/screens/offboarding-fnf-screen/offboarding-fnf-screen.component.ts`
  - `frontend/src/app/screens/payroll-screen/payroll-screen.component.ts`
  - `frontend/src/app/screens/time-attendance-screen/time-attendance-screen.component.ts`
  - `frontend/src/app/screens/recruitment-screen/recruitment-screen.component.ts`
  - `frontend/src/app/screens/admin-ops-screen/admin-ops-screen.component.ts`
  - `frontend/src/app/screens/bgv-screen/bgv-screen.component.ts`
  - `frontend/src/app/screens/onboarding-docs-screen/onboarding-docs-screen.component.ts`
  - `frontend/src/app/screens/risk-audit-screen/risk-audit-screen.component.ts`
  - `backend/employee-master-service/src/main/java/com/enterprise/hrms/employee/controller/EmployeeController.java`
  - `backend/employee-master-service/src/main/java/com/enterprise/hrms/employee/controller/OffboardingController.java`
  - `backend/employee-master-service/src/main/java/com/enterprise/hrms/employee/repository/OffboardingCaseRepository.java`
- **Resolution Implemented:** Added UI self-service scoping + `*appHasRole` guards, backend `isEmployeeOnly` checks on `EmployeeController` and `OffboardingController`, employee/year-filtered demo fallbacks, local item preservation on refresh, and `isBackendOffline` vs `extractHttpError` error banners across all 9 operational screens.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] As `ROLE_EMPLOYEE`, `/employees/directory` shows only `EMP-3088` with no peer lookup or PAN unmask button, and `/offboarding/fnf` shows only `EMP-3088` cases with no `Checker remarks` input.
  - [ ] Direct API attempts by `ROLE_EMPLOYEE` against peer employee profiles, PII unmask, or FnF decision return `HTTP 403`.

### `HRMS-E2E-011`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-011` | **Mapped Stories:** `HRMS-907`, `HRMS-911`
  - **Type:** Security / Bug | **Priority:** Blocker | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-14 | **Environment:** Angular `app.routes.ts`, `api-gateway`, `payroll-statutory-service`, `time-attendance-service`
- **Root Cause:** `/payroll/console` route allowed `ROLE_EMPLOYEE` and `ROLE_MANAGER`, Gateway `SecurityConfig` lacked method-level RBAC on payroll batches, ECR, employee creation, PII unmask, timesheet approval, offboarding, and notification dispatch, and `PayrollController`/`TimesheetController` lacked `isEmployeeOnly` self-scoping.
- **Linked Files:**
  - `frontend/src/app/app.routes.ts`
  - `backend/api-gateway/src/main/java/com/enterprise/hrms/gateway/config/SecurityConfig.java`
  - `backend/api-gateway/src/test/java/com/enterprise/hrms/gateway/config/SecurityConfigTest.java`
  - `backend/payroll-statutory-service/src/main/java/com/enterprise/hrms/payroll/controller/PayrollController.java`
  - `backend/time-attendance-service/src/main/java/com/enterprise/hrms/timeattendance/controller/TimesheetController.java`
- **Resolution Implemented:** Removed `ROLE_EMPLOYEE` and `ROLE_MANAGER` from `/payroll/console`, tightened Gateway `SecurityConfig` rules (verified by `SecurityConfigTest`), and added `isEmployeeOnly` + `resolveCallerEmployeeId` checks in `PayrollController` and `TimesheetController`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] Direct browser navigation to `/payroll/console` as `ROLE_EMPLOYEE` is blocked by `rbacGuard`.
  - [ ] `ROLE_EMPLOYEE` receives `403` on `/api/v1/payroll/batches/run`, `/api/v1/payroll/ecr/**`, `/api/v1/time/timesheets/*/approve`, `/api/v1/admin/cache/**`, `/api/v1/audit/**`, `/api/v1/risk-audit/**`, and `/api/v1/recruitment/**`.

### `HRMS-E2E-012`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-012` | **Mapped Stories:** `HRMS-905`, `HRMS-908`
  - **Type:** Bug | **Priority:** Critical | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-14 | **Environment:** `notification-pdf-service`, `api-gateway`, Angular `NotificationStore` + `AppShellComponent`
- **Root Cause:** `NotificationStore` was static in-memory only; `AppShellComponent` never fetched backend notifications or reset on logout; and Gateway blocked `ROLE_EMPLOYEE` from reading or marking notifications read.
- **Linked Files:**
  - `frontend/src/app/core/state/notification.store.ts`
  - `frontend/src/app/shared/components/app-shell/app-shell.component.ts`
  - `backend/api-gateway/src/main/java/com/enterprise/hrms/gateway/config/SecurityConfig.java`
- **Resolution Implemented:** Added `load()`, `markRead()`, `markAllRead()`, `reset()`, and `mapBackendNotification()` in `NotificationStore`, wired `AppShellComponent.ngOnInit()` and clickable notification items, and permitted authenticated notification read/mark-read endpoints in `SecurityConfig`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] Header notification bell loads persisted records from `notification-pdf-service` for both Admin and Employee.
  - [ ] Clicking an item (`PATCH /read`) or `Mark all read` (`POST /mark-all-read`) persists across reload without `403`/`500`.

### `HRMS-E2E-013`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-013` | **Mapped Stories:** `HRMS-802`, `HRMS-906`
  - **Type:** Bug | **Priority:** Critical | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-14 | **Environment:** `audit-log-service`, `employee-master-service`, `onboarding-docs-service`, `risk-audit-service`, Angular `HrmsApiService`
- **Root Cause:** `AuditLog` JSON fields (`auditId`, `createdAt`, `actorId`, `actorRoles`, `correlationId`) did not match Angular `AuditLogEntry`, and domain actions (`PII_UNMASK`, onboarding packet generation, risk decisions) did not emit HTTP audit events to `audit-log-service`.
- **Linked Files:**
  - `frontend/src/app/features/hrms-api.service.ts`
  - `backend/employee-master-service/src/main/java/com/enterprise/hrms/employee/controller/EmployeeController.java`
  - `backend/onboarding-docs-service/src/main/java/com/enterprise/hrms/onboardingdocs/service/OnboardingDocsService.java`
  - `backend/risk-audit-service/src/main/java/com/enterprise/hrms/riskaudit/service/RiskAuditService.java`
  - `backend/onboarding-docs-service/pom.xml`, `backend/risk-audit-service/pom.xml`
- **Resolution Implemented:** Normalized `getAuditLogs()` in `HrmsApiService` and added `POST /api/v1/audit/events` emission in `EmployeeController`, `OnboardingDocsService`, and `RiskAuditService`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] Triggering PII unmask, onboarding doc generation, or a risk decision creates a live row in `hrms_audit_db.audit_logs` visible with populated columns on `/admin/ops` (`/admin/audit-logs`).

### `HRMS-E2E-014`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-014` | **Mapped Stories:** `HRMS-701`, `HRMS-907`, `HRMS-912`
  - **Type:** Bug | **Priority:** Critical | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-14 | **Environment:** `payroll-statutory-service` + Angular `SCR-10` / `SCR-11`
- **Root Cause:** `PayrollScreenComponent` omitted `employeeId` when calling `getMyPayslips(year)`, defaulted `employerEntityId` to `TCSL-IN`, and `hrms_payroll_db` lacked seeded payslips for key demo accounts across 2025/2026.
- **Linked Files:**
  - `frontend/src/app/features/hrms-api.service.ts`
  - `frontend/src/app/screens/payroll-screen/payroll-screen.component.ts`
  - `backend/payroll-statutory-service/src/main/java/com/enterprise/hrms/payroll/controller/PayrollController.java`
  - `backend/payroll-statutory-service/src/main/java/com/enterprise/hrms/payroll/config/PayrollDataSeeder.java`
- **Resolution Implemented:** Forwarded `employeeId` in `getMyPayslips(year, employeeId)`, switched default entity to `ENT-01`, enforced `isEmployeeOnly` self-scoping in `PayrollController`, and added `PayrollDataSeeder`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] `/payroll/my-payslips` as `employee@hrms.local` (`EMP-3088`) returns `EMP-3088` payslips for both `2026` and `2025`.
  - [ ] `/payroll/console` as `admin@hrms.local` runs a batch for `ENT-01` cleanly.

### `HRMS-E2E-015`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-015` | **Mapped Stories:** `HRMS-202`, `HRMS-906`
  - **Type:** Bug | **Priority:** Major | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-14 | **Environment:** `cache-management-service` + Angular `SCR-14` / `SCR-15`
- **Root Cause:** `AdminOpsScreenComponent` unconditionally loaded cache policies for non-cache-admin roles (`403`), shared one `demoMode` signal across cache and audit sections, and failed to normalize `CachePolicy` / `EvictResponse` DTOs; `CachePolicyController` only mapped `/api/v1/cache`.
- **Linked Files:**
  - `frontend/src/app/screens/admin-ops-screen/admin-ops-screen.component.ts`
  - `frontend/src/app/features/hrms-api.service.ts`
  - `backend/cache-management-service/src/main/java/com/enterprise/hrms/cachemgmt/controller/CachePolicyController.java`
  - `backend/cache-management-service/src/main/java/com/enterprise/hrms/cachemgmt/entity/CachePolicy.java`
- **Resolution Implemented:** Restricted cache policy fetch/section to `ROLE_SUPER_ADMIN`/`ROLE_HR_HEAD`, split `cacheDemoMode`/`auditDemoMode`, added `/api/v1/admin/cache` controller mapping and `CachePolicy` `@JsonGetter` aliases, and normalized `EvictResponse` + `getCachePolicies()` in Angular.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] Admin views live cache policies and triggers `Broadcast Evict` showing valid namespace/status banner (no `undefined`).
  - [ ] `ROLE_RISK_AUDITOR` / `ROLE_FINANCE` views `/admin/ops` audit logs with zero `403` network errors.

### `HRMS-E2E-016`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-016` | **Mapped Stories:** `HRMS-903`, `HRMS-904`, `HRMS-908`
  - **Type:** Bug | **Priority:** Major | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-14 | **Environment:** Angular `AppShellComponent` + `user-iam-service`
- **Root Cause:** `saveManageAccount()` and `saveAvatar()` did not call `PUT /api/v1/iam/me`, `onRoleSwitch()` did not redirect off unauthorized screens, `SCR-05` omitted `ROLE_VP_HEAD`, and `onSignOut()` left `SessionTimeoutService` and `NotificationStore` running.
- **Linked Files:**
  - `frontend/src/app/shared/components/app-shell/app-shell.component.ts`
- **Resolution Implemented:** Wired `api.updateMyProfile()` in `saveManageAccount()` and `saveAvatar()`, added redirect to `defaultDashboardRoute()` in `onRoleSwitch()`, added `ROLE_VP_HEAD` to `SCR-05`, and called `sessionTimeout.stop()` + `notifStore.reset()` in `onSignOut()`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] Updating profile details or avatar persists across page reload via `GET /api/v1/iam/me`.
  - [ ] Switching preview role to `ROLE_EMPLOYEE` while on `/admin/ops` redirects to `/dashboard/user`.

### `HRMS-E2E-017`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-017` | **Mapped Stories:** `HRMS-902`, `HRMS-909`
  - **Type:** Security / Bug | **Priority:** Critical | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-14 | **Environment:** Angular `LoginScreenComponent`, `environment.ts` / `environment.prod.ts`
- **Root Cause:** Quick-Login bypass buttons were unconditionally rendered in `LoginScreenComponent` without an environment/host guard.
- **Linked Files:**
  - `frontend/src/app/screens/login-screen/login-screen.component.ts`
  - `frontend/src/app/core/auth/keycloak-auth.service.ts`
  - `frontend/src/app/core/state/user-profile.store.ts`
  - `frontend/src/environments/environment.ts`
  - `frontend/src/environments/environment.prod.ts`
  - `frontend/angular.json`
- **Resolution Implemented:** Added `environment.enableQuickLogin` (`true` in dev, `false` in production build replacement) gating `LoginScreenComponent.showQuickLogin` and demo session/profile restoration in `sessionStorage`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] Production Podman UI (`http://localhost:4200/login`) renders `Sign in with SSO` without exposing `Quick Login` bypass buttons, and dev builds only expose quick login on `localhost` / `127.0.0.1`.

### `HRMS-E2E-018`
- **Creation Metadata:**
  - **Mapped Issue:** `ISSUE-018` | **Mapped Stories:** `HRMS-101`, `HRMS-602`, `HRMS-802`
  - **Type:** Configuration / Bug | **Priority:** Critical | **Status:** `IN REVIEW / PENDING E2E VERIFICATION`
  - **Created:** 2026-12-14 | **Environment:** `infra/compose.yaml`
- **Root Cause:** Compose environment lacked `AUDIT_LOG_SERVICE_URL` for microservices, lacked MinIO S3 variables for `notification-pdf-service`, and set `api-gateway` `KEYCLOAK_ISSUER_URI` / `KEYCLOAK_JWKS_URI` to `host.containers.internal:8180` without `SPRING_PROFILES_ACTIVE: podman`.
- **Linked Files:**
  - `infra/compose.yaml`
- **Resolution Implemented:** Added `AUDIT_LOG_SERVICE_URL: http://audit-log-service:8089` to `x-backend-environment`, configured `SPRING_PROFILES_ACTIVE: podman`, `KEYCLOAK_ISSUER_URI`, and `KEYCLOAK_JWKS_URI` on `api-gateway`, and added `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, and `S3_BUCKET` on `notification-pdf-service`.
- **Acceptance Criteria (for `CLOSED` transition):**
  - [ ] Compose-managed microservices emit audit events to `http://audit-log-service:8089` and `api-gateway` validates Keycloak JWTs issued for `http://localhost:8180/realms/hrms-enterprise` via internal `http://keycloak:8080/.../certs`.
