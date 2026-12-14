# HRMS Portal — E2E Open & Resolved Issues Tracker

**Last Updated:** 2026-12-14  
**Active Branch:** `feature/ui-prototype-fullstack-sync`  
**Target Environment:** Local Docker Full-Stack (`http://localhost:4200`, API Gateway `http://localhost:8081`, Keycloak `http://localhost:8180` realm `hrms-enterprise`, 11 microservices on `8081`–`8091`)  
**Jira Ticket Cross-Reference:** [`docs/JIRA_E2E_ISSUE_TICKETS.md`](./JIRA_E2E_ISSUE_TICKETS.md) | [`docs/05-jira-epics-and-stories.md`](./05-jira-epics-and-stories.md)  
**Baseline Report:** [`docs/MANUAL_E2E_TESTING_REPORT.md`](./MANUAL_E2E_TESTING_REPORT.md)

> **Verification Gate Policy**: All issues below currently have code fixes implemented on `feature/ui-prototype-fullstack-sync`, **but live `/browser` end-to-end re-testing against the rebuilt Docker stack has NOT yet completed**. Verification status is therefore explicitly tracked as **`FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`** until live browser + container evidence is captured and signed off.

---

## 1. Summary Ledger

| Issue ID | Jira Ticket | Related Story | Area / Component | Severity | Original Status | Current Verification Status |
|---|---|---|---|---|---|---|
| `ISSUE-001` | `HRMS-E2E-001` | `HRMS-101`, `HRMS-401..802` | Microservices Startup, JPA DDL & Baseline Data Seeding (`DEF-006`) | Critical | **OPEN** | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-002` | `HRMS-E2E-002` | `HRMS-102`, `HRMS-908` | API Gateway Docker Routing, CORS & KeyResolver | Critical | **OPEN** | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-005` | `HRMS-E2E-005` | `HRMS-301`, `HRMS-304` | OIDC Session Persistence on Reload/Direct URL & RP-Initiated Logout | High | **OPEN** | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-006` | `HRMS-E2E-006` | `HRMS-303`, `HRMS-903` | `/api/v1/iam/me` Department, Entity Name & Email Fallback (`DEF-007`) | Medium | **OPEN** | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-007` | `HRMS-E2E-007` | `HRMS-801`, `HRMS-906` | Time & Attendance API Contract, Field Aliases & Approver Handling | High | **OPEN** | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-008` | `HRMS-E2E-008` | `HRMS-401`, `HRMS-601`, `HRMS-901` | Onboarding Docs List Endpoint & Recruitment JD `mandatorySkills` DTO | High | **OPEN** | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-009` | `HRMS-E2E-009` | `HRMS-909`, `HRMS-910` | `/admin/ops` Shell Header Fallback (`SCR-03` vs `SCR-14/15`) & `HasRoleDirective` Reactivity | Medium | **OPEN** | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-010` | `HRMS-E2E-010` | `HRMS-911`, `HRMS-912` | Employee RBAC Scoping on Directory PII & Offboarding FnF + Demo Filtering & Error Surfacing | High | **OPEN** | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-011` | `HRMS-E2E-011` | `HRMS-907`, `HRMS-911` | `/payroll/console` Route, API Gateway & Downstream Controller RBAC Scoping | Critical | **OPEN** (New) | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-012` | `HRMS-E2E-012` | `HRMS-905`, `HRMS-908` | `NotificationStore` Live Backend Hydration, Read/Mark-All-Read & Reset | High | **OPEN** (New) | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-013` | `HRMS-E2E-013` | `HRMS-802`, `HRMS-906` | `AuditLog` DTO Normalization & Live Audit Event Emission (`POST /api/v1/audit/events`) | High | **OPEN** (New) | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-014` | `HRMS-E2E-014` | `HRMS-701`, `HRMS-907`, `HRMS-912` | `PayrollScreenComponent` `employeeId` Query Forwarding, `PayrollDataSeeder` & `ENT-01` Alignment | High | **OPEN** (New) | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-015` | `HRMS-E2E-015` | `HRMS-202`, `HRMS-906` | `AdminOpsScreenComponent` Cache RBAC, Split Demo Flags & `EvictResponse`/`CachePolicy` Normalization | Medium | **OPEN** (New) | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-016` | `HRMS-E2E-016` | `HRMS-903`, `HRMS-904`, `HRMS-908` | `AppShellComponent` Profile Persistence (`PUT /api/v1/iam/me`), Role-Switch Redirect & Logout Cleanup | Medium | **OPEN** (New) | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-017` | `HRMS-E2E-017` | `HRMS-902`, `HRMS-909` | `LoginScreenComponent` Quick-Login Production Build & Host Exposure Guard | High | **OPEN** (New) | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |
| `ISSUE-018` | `HRMS-E2E-018` | `HRMS-101`, `HRMS-602`, `HRMS-802` | `infra/docker-compose.yml` `AUDIT_LOG_SERVICE_URL`, Gateway Keycloak URIs & MinIO S3 Env Vars | High | **OPEN** (New) | `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION` |

> **Historical Continuity Note (`ISSUE-003`, `ISSUE-004` / `DEF-001..DEF-005`)**: Earlier baseline defects `DEF-001` through `DEF-005` (Nginx SPA fallback, `jwtAuthInterceptor` `traceparent` CORS preflight, WebFlux Gateway property prefix, `UserIdentityHeadersFilter`, and `IamMeResponse` `roles` vs `rbacRoles` redirect loop) were resolved in the 2026-12-01 baseline (`MANUAL_E2E_TESTING_REPORT.md` Section 2). Remaining `DEF-006` and `DEF-007` plus subsequent full-stack E2E findings are tracked as `ISSUE-001`, `ISSUE-002`, and `ISSUE-005`–`ISSUE-018` below.

---

## 2. Baseline Open Issues & Implemented Fixes (`ISSUE-001`, `ISSUE-002`, `ISSUE-005`–`ISSUE-010`)

### `ISSUE-001` — Downstream Microservices Offline, Schema Validation Failures & Empty Initial Data (`DEF-006`)
- **Jira Ticket:** [`HRMS-E2E-001`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-001) | **Story:** `HRMS-101`, `HRMS-401..HRMS-802` | **Severity:** Critical
- **Original OPEN Details:**
  - **Symptom:** During 2026-12-01 E2E testing (`TC-FE-008..015`, `TC-FE-018..021`), 8 downstream microservices (`recruitment-service`, `risk-audit-service`, `bgv-service`, `onboarding-docs-service`, `employee-master-service`, `payroll-statutory-service`, `audit-log-service`, `time-attendance-service`) returned `500`/`404`, forcing screens into `DEMO DATA (BACKEND OFFLINE)` mode.
  - **Root Cause:** Services were either stopped or failed startup against fresh databases because `spring.jpa.hibernate.ddl-auto` was hardcoded to `validate` without schema bootstrap, Actuator health probes were missing on some services (`recruitment-service`), and empty tables lacked baseline domain data for Admin (`EMP-0001`), Employee (`EMP-3088`), HR (`EMP-1024`, `EMP-0102`), and Finance (`EMP-0205`) workflows.
- **Resolution / Code Fix Implemented:**
  - Parameterized `spring.jpa.hibernate.ddl-auto: ${SPRING_JPA_HIBERNATE_DDL_AUTO:update}` across `audit-log-service`, `bgv-service`, `cache-management-service`, `employee-master-service`, `notification-pdf-service`, `onboarding-docs-service`, `payroll-statutory-service`, `recruitment-service`, `risk-audit-service`, `time-attendance-service`, and `user-iam-service` `application.yml` files.
  - Added Actuator `health,info,prometheus,metrics` and `probes.enabled: true` configuration in `backend/recruitment-service/src/main/resources/application.yml`.
  - Added idempotent startup data seeders across all 11 backend services (`AuditDataSeeder`, `BgvDataSeeder`, `CacheDataSeeder`, `EmployeeDataSeeder`, `IamDataSeeder`, `NotificationDataSeeder`, `OnboardingDataSeeder`, `PayrollDataSeeder`, `RecruitmentDataSeeder`, `RiskAuditDataSeeder`, `TimeDataSeeder`).
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-002` — API Gateway Docker Routing, Service Hostnames, CORS & `KeyResolver` Defects
- **Jira Ticket:** [`HRMS-E2E-002`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-002) | **Story:** `HRMS-102`, `HRMS-908` | **Severity:** Critical
- **Original OPEN Details:**
  - **Symptom:** Requests through `hrms-api-gateway` (`8081`) failed with `404`/`500` on `/api/v1/admin/cache/**`, `/api/v1/risk/**`, `/api/v1/offboarding/**`, `/api/v1/time/**`, and `/api/v1/notifications/**`, or failed CORS preflight when `X-Idempotency-Key` was sent by Angular `HrmsApiService`.
  - **Root Cause:**
    1. `backend/api-gateway/src/main/resources/application-docker.yml` referenced `hrms-*` container hostnames (`http://hrms-recruitment-service:8083`, etc.) instead of Docker Compose service names (`http://recruitment-service:8083`, etc.) and omitted `/api/v1/admin/cache/**` and `/api/v1/risk/**` path predicates.
    2. `backend/api-gateway/src/main/resources/application.yml` omitted Dapr routes for `/api/v1/admin/cache/**`, `/api/v1/risk/**`, and `/api/v1/offboarding/**`.
    3. `SecurityConfig.corsConfigurationSource()` allowed `Authorization, Content-Type, X-Requested-With, X-Tenant-Id, traceparent` but omitted `X-Idempotency-Key`.
    4. `ApiGatewayApplication.userOrIpKeyResolver()` called `.map(Principal::getName)` which could emit `null` if a principal name was null rather than safely using `.flatMap(principal -> Mono.justOrEmpty(principal.getName()))`.
- **Resolution / Code Fix Implemented:**
  - Updated `backend/api-gateway/src/main/resources/application-docker.yml` service URIs to Docker network DNS names (`recruitment-service:8083`, `risk-audit-service:8084`, `bgv-service:8085`, `onboarding-docs-service:8086`, `employee-master-service:8087`, `payroll-statutory-service:8088`, `audit-log-service:8089`, `notification-pdf-service:8090`, `time-attendance-service:8091`) and added `/api/v1/admin/cache/**` and `/api/v1/risk/**` predicates.
  - Added corresponding `cache-management-admin-service`, `risk-audit-alias-service`, and `offboarding-service` routes in `backend/api-gateway/src/main/resources/application.yml`.
  - Added `X-Idempotency-Key` to `SecurityConfig.corsConfigurationSource()` allowed headers and hardened `ApiGatewayApplication.userOrIpKeyResolver()` with `Mono.justOrEmpty(principal.getName())`.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-005` — OIDC Session Loss on Page Reload / Direct URL Navigation & Incomplete Logout Cleanup
- **Jira Ticket:** [`HRMS-E2E-005`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-005) | **Story:** `HRMS-301`, `HRMS-304` | **Severity:** High
- **Original OPEN Details:**
  - **Symptom:** Reloading a protected Angular route (e.g., `F5` on `/employees/directory` or `/payroll/my-payslips`) or navigating directly to a protected URL redirected the user back to `/login` even with an active Keycloak session; logout did not pass `id_token_hint`, stop `SessionTimeoutService`, or clear `NotificationStore`.
  - **Root Cause:**
    1. `KeycloakAuthService` held tokens strictly in signals without tab-scoped `sessionStorage` restoration, and `silentRefresh()` fell back to a hidden iframe (`refreshViaHiddenIframe`) blocked by frame policies.
    2. `authGuard` was synchronous and did not attempt `silentRefresh()` or `userStore.loadProfile()` before redirecting to `/login`, nor did it start `sessionTimeout`.
    3. `KeycloakAuthService.logout()` did not store or pass `id_token_hint` to Keycloak RP-initiated logout.
- **Resolution / Code Fix Implemented:**
  - Updated `frontend/src/app/core/auth/keycloak-auth.service.ts` to store tab-scoped `OIDC_SESSION_KEY` (`accessToken`, `refreshToken`, `idToken`, `expiresAtMs`) in `sessionStorage` (purged completely on `logout()`), restore valid sessions in the constructor, use refresh-token grant in `silentRefresh()` (removing broken iframe fallback), and include `id_token_hint` on Keycloak logout redirect.
  - Updated `frontend/src/app/core/auth/auth.guard.ts` to asynchronously restore sessions via `authService.silentRefresh()`, load `userStore.loadProfile()` when missing (clearing session on failure), and invoke `sessionTimeout.start()`.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-006` — Blank `Department` & Missing Entity Name / Profile Resolution in `/api/v1/iam/me` (`DEF-007`)
- **Jira Ticket:** [`HRMS-E2E-006`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-006) | **Story:** `HRMS-303`, `HRMS-903` | **Severity:** Medium
- **Original OPEN Details:**
  - **Symptom:** On `/dashboard/user` (`TC-FE-017`), `Department:` rendered blank and `employerEntityName` displayed raw ID `ENT-01` instead of `NexaTech Cloud Systems Pvt. Ltd.`; additionally, if `X-User-Id` held a Keycloak UUID subject rather than email, `IamController.findProfile()` did not fall back to `X-User-Email`.
  - **Root Cause:** `IamController.findProfile(headerUserId, headerEmail)` returned immediately on `userProfileRepository.findByUserId(headerUserId)` without checking `byUserId.isPresent()`, `IamDataSeeder` did not populate missing `department`/`designation` on existing rows, and `UserProfileStore` lacked an `ENT-01`/`ENT-02` legal name lookup map.
- **Resolution / Code Fix Implemented:**
  - Updated `backend/user-iam-service/src/main/java/com/enterprise/hrms/iam/controller/IamController.java` (`findProfile`) so an empty `findByUserId` falls back to `userProfileRepository.findByEmail(headerEmail.trim())`.
  - Added `IamDataSeeder` (`backend/user-iam-service/.../config/IamDataSeeder.java`) seeding/backfilling `department`, `designation`, `employeeId`, and `employerEntityId` for `admin@hrms.local`, `employee@hrms.local`, `hr.head@hrms.local`, `finance@hrms.local`, `arjun.mehta@hrms.local`, and `hr.ops@hrms.local`.
  - Added `EMPLOYER_ENTITY_NAMES` mapping (`ENT-01` -> `NexaTech Cloud Systems Pvt. Ltd.`, `ENT-02` -> `NexaTech Digital Solutions LLP`) in `frontend/src/app/core/state/user-profile.store.ts` and aligned demo profile entity/employee IDs (`EMP-0205`, `EMP1001`, `ENT-02` for `ROLE_HR_OPS`).
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-007` — Time & Attendance API Contract & DTO Schema Mismatch (`POST/GET /api/v1/time/timesheets`)
- **Jira Ticket:** [`HRMS-E2E-007`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-007) | **Story:** `HRMS-801`, `HRMS-906` | **Severity:** High
- **Original OPEN Details:**
  - **Symptom:** Calling `POST /api/v1/time/timesheets`, `GET /api/v1/time/timesheets` (without `employeeId` param for manager approval queue), or `POST /api/v1/time/timesheets/{id}/approve` from `TimeAttendanceScreenComponent` failed with `404`/`400` or rendered empty dates/statuses.
  - **Root Cause:** `TimesheetController` only exposed `/timesheets/submit`, required `@RequestParam String employeeId` on `GET /timesheets`, rejected blank `approverId` on `ApproveTimesheetRequest`, and `TimesheetEntry` serialized `weekStart` and `approvalStatus` (`PENDING_MANAGER`) while the Angular UI expected `weekStartDate`, `status`, `leaveDays`, and `remarks`.
- **Resolution / Code Fix Implemented:**
  - Updated `backend/time-attendance-service/src/main/java/com/enterprise/hrms/timeattendance/controller/TimesheetController.java` to expose UI-compatible `POST /api/v1/time/timesheets` (`UiSubmitTimesheetRequest`), optional `@RequestParam(required = false) String employeeId` on `GET /timesheets` (calling `findAllByOrderByWeekStartDesc()` for elevated roles), and `ApproveTimesheetRequest` defaulting blank `approverId` to `SYSTEM_APPROVER` while persisting `remarks`.
  - Updated `TimesheetEntry.java` with `leaveDays`, `remarks`, `@JsonGetter("weekStartDate")`, and `@JsonGetter("status")`, and added unit tests in `TimesheetControllerTest.java`.
  - Updated `HrmsApiService` (`normalizeTimesheet`, `TimesheetStatus` including `PENDING_MANAGER`, `approverId` injection) and `TimeAttendanceScreenComponent` (`pendingApprovals` matching `SUBMITTED` or `PENDING_MANAGER`, plus `*appHasRole` including `ROLE_HR_HEAD`, `ROLE_VP_HEAD`).
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-008` — Onboarding Docs Listing Endpoint & Recruitment JD `mandatorySkills` Serialization Gap
- **Jira Ticket:** [`HRMS-E2E-008`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-008) | **Story:** `HRMS-401`, `HRMS-601`, `HRMS-901` | **Severity:** High
- **Original OPEN Details:**
  - **Symptom:** `/onboarding/documents` (`SCR-08`) displayed static hardcoded `DEMO_BATCHES` instead of loading persisted documents from `onboarding-docs-service`, and `GET /api/v1/recruitment/requisitions` returned `mandatorySkillsCsv` without the `mandatorySkills: string[]` array expected by `RecruitmentScreenComponent`.
  - **Root Cause:** `OnboardingDocsController` lacked `GET /api/v1/onboarding/documents` (only supporting `/{applicationId}`), `OnboardingDocsScreenComponent` lacked `ngOnInit()` API hydration, and `JobRequisition` lacked a `@JsonGetter("mandatorySkills")` projection.
- **Resolution / Code Fix Implemented:**
  - Added `GET /api/v1/onboarding/documents` (`@RequestParam(required = false) String applicationId`) to `OnboardingDocsController`, `getAllDocuments()` to `OnboardingDocsService`, and `findAllByOrderByCreatedAtDesc()` to `LegalDocumentRepository`.
  - Updated `HrmsApiService.getOnboardingDocuments()` and `OnboardingDocsScreenComponent.ngOnInit()` to load live documents and group them by `applicationId`, falling back to `DEMO_BATCHES` only when backend is offline.
  - Added `@JsonGetter("mandatorySkills")` in `backend/recruitment-service/src/main/java/com/enterprise/hrms/recruitment/entity/JobRequisition.java` splitting `mandatorySkillsCsv`.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-009` — `/admin/ops` Shell Header Fallback (`SCR-03` vs `SCR-14/15`) & `HasRoleDirective` Role Preview Reactivity
- **Jira Ticket:** [`HRMS-E2E-009`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-009) | **Story:** `HRMS-904`, `HRMS-910` | **Severity:** Medium
- **Original OPEN Details:**
  - **Symptom:** Navigating to `/admin/ops` displayed `SCR-03` / `Command Center` in the shell topbar and `<h1 id="screen-heading">` instead of `SCR-14 / SCR-15` `Cache & Audit Operations`. Additionally, `*appHasRole` read `userStore.roles()` rather than `userStore.effectiveRoles()`, so preview role switching in `AppShellComponent` did not dynamically re-evaluate template directives.
  - **Root Cause:** `NAV_ITEMS` only listed `/admin/cache` and `/admin/audit-logs`, causing `NAV_ITEMS.find((item) => url.startsWith(item.route))` to miss `/admin/ops` and fall back to `list[0]` (`SCR-03`), while `HasRoleDirective` tracked `this.userStore.roles()` instead of `this.userStore.effectiveRoles()`.
- **Resolution / Code Fix Implemented:**
  - Updated `AppShellComponent.activeNav` (`frontend/src/app/shared/components/app-shell/app-shell.component.ts`) to explicitly return `SCR-14 / SCR-15` (`Cache & Audit Operations`, `/admin/ops`) when `url.startsWith('/admin/ops')`.
  - Updated `frontend/src/app/shared/directives/has-role.directive.ts` to read `this.userStore.effectiveRoles()` inside its reactive `effect()`.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-010` — Employee RBAC Scoping on Directory PII & Offboarding FnF + Demo Filtering & Reachable HTTP Error Masking
- **Jira Ticket:** [`HRMS-E2E-010`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-010) | **Story:** `HRMS-911`, `HRMS-912` | **Severity:** High
- **Original OPEN Details:**
  - **Symptom:**
    1. `ROLE_EMPLOYEE` could type another employee's ID (e.g., `EMP1001`) in `/employees/directory` and trigger `Unmask PAN` (`TC-FE-018`), and `/offboarding/fnf` displayed other employees' cases (`OFF-401`) and the `Checker remarks` input to `ROLE_EMPLOYEE`.
    2. Static demo fallbacks ignored queried `employeeId` (always showing `Arjun Mehta`), ignored queried `year` on payslips, exposed other employees' timesheets, wiped locally created requisitions/timesheets on `Refresh`, and masked reachable HTTP `400`/`403`/`404`/`500` errors as `DEMO DATA (BACKEND OFFLINE)`.
  - **Root Cause:** Missing `*appHasRole` / `canLookupOthers` / `canViewAllCases` UI guards, missing backend `isEmployeeOnly` self-scoping in `EmployeeController` and `OffboardingController`, and unconditional `catch {}` blocks in 9 screen components treating every error identically to a network outage.
- **Resolution / Code Fix Implemented:**
  - **UI RBAC & Self-Scoping:**
    - `EmployeeMasterScreenComponent`: Added `canLookupOthers` (`ROLE_HR_OPS`, `ROLE_HR_HEAD`, `ROLE_VP_HEAD`, `ROLE_MANAGER`, `ROLE_SUPER_ADMIN`), locked `ROLE_EMPLOYEE` to self-service profile, and gated the PAN unmask block with `*appHasRole="['ROLE_HR_OPS', 'ROLE_HR_HEAD', 'ROLE_RISK_AUDITOR', 'ROLE_FINANCE', 'ROLE_PAYROLL_ADMIN', 'ROLE_SUPER_ADMIN']"`.
    - `OffboardingFnfScreenComponent`: Added `canViewAllCases` + `visibleCases` filtering to `profile.employeeId`, made `employeeId` input `readonly` for non-elevated roles, and gated `checkerRemarks` with `*appHasRole="['ROLE_PAYROLL_ADMIN', 'ROLE_FINANCE', 'ROLE_HR_HEAD', 'ROLE_SUPER_ADMIN']"`.
  - **Backend Self-Scoping:**
    - `EmployeeController`: Enforced `isEmployeeOnly` checks on `GET /{employeeId}` (403 on peer IDs), `GET /` (self-record only), `POST /` (403), and `POST /{employeeId}/pii-unmask` (403).
    - `OffboardingController` + `OffboardingCaseRepository`: Added `findByEmployeeId` and enforced `isEmployeeOnly` scoping on `GET /cases`, `POST /resignations` (self-only), and `POST /cases/{caseId}/fnf-decision` (403).
  - **Demo Filtering & Error Surfacing:**
    - Added `DEMO_EMPLOYEES` map in `EmployeeMasterScreenComponent`, year filtering in `PayrollScreenComponent`, employee scoping + local entry preservation in `TimeAttendanceScreenComponent` and `RecruitmentScreenComponent`, and `isBackendOffline(err)` (`status` in `[0, 502, 503, 504]`) vs `extractHttpError(err)` error banners across all 9 operational screens.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

---

## 3. Newly Uncovered Issues from Code/RBAC/Contract Audit (`ISSUE-011`–`ISSUE-018`)

### `ISSUE-011` — `/payroll/console` Route, API Gateway & Downstream Controller RBAC Enforcement Gaps
- **Jira Ticket:** [`HRMS-E2E-011`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-011) | **Story:** `HRMS-907`, `HRMS-911` | **Severity:** Critical
- **Original OPEN Details:**
  - **Symptom:** `frontend/src/app/app.routes.ts` permitted `ROLE_EMPLOYEE` and `ROLE_MANAGER` on `/payroll/console`; `SecurityConfig.java` permitted `/api/v1/payroll/**` broadly (including `POST /batches/run` and `GET /ecr/**` for `ROLE_EMPLOYEE`), lacked explicit restrictions on `POST /api/v1/employees`, `POST /api/v1/employees/*/pii-unmask`, `POST /api/v1/time/timesheets/*/approve`, `/api/v1/offboarding/**`, and omitted `ROLE_HR_HEAD`, `ROLE_VP_HEAD`, `ROLE_FINANCE`, `ROLE_PRODUCT_MANAGER` on Gateway routes.
  - **Root Cause:** Initial Gateway `SecurityConfig` and Angular `app.routes.ts` predated the 10-role IT/product matrix (`HRMS-907`) and fine-grained method-level RBAC boundaries, and `PayrollController` / `TimesheetController` lacked downstream `isEmployeeOnly` checks.
- **Resolution / Code Fix Implemented:**
  - Updated `frontend/src/app/app.routes.ts` for `payroll/console` to allow only `['ROLE_PAYROLL_ADMIN', 'ROLE_FINANCE', 'ROLE_HR_HEAD', 'ROLE_SUPER_ADMIN']`.
  - Updated `backend/api-gateway/src/main/java/com/enterprise/hrms/gateway/config/SecurityConfig.java` with fine-grained rules for `/api/v1/cache/**` & `/api/v1/admin/cache/**`, `/api/v1/audit/**`, `POST /api/v1/payroll/batches/run`, `GET /api/v1/payroll/ecr/**`, `/api/v1/risk-audit/**`, `/api/v1/recruitment/**`, `/api/v1/onboarding/**`, `/api/v1/bgv/**`, `/api/v1/iam/**` (`authenticated()`), `POST /api/v1/time/timesheets/*/approve`, `/api/v1/offboarding/**`, `POST /api/v1/employees`, `POST /api/v1/employees/*/pii-unmask`, and granular `/api/v1/notifications/**` rules, backed by new tests in `SecurityConfigTest.java`.
  - Updated `PayrollController.java` and `TimesheetController.java` with `isEmployeeOnly` + `resolveCallerEmployeeId` enforcement (403 on cross-employee access or privileged mutations).
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-012` — `NotificationStore` Disconnected from Live `notification-pdf-service` Backend
- **Jira Ticket:** [`HRMS-E2E-012`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-012) | **Story:** `HRMS-905`, `HRMS-908` | **Severity:** High
- **Original OPEN Details:**
  - **Symptom:** The header notification bell popover always showed a single hardcoded `NTF-1001` item, clicking a notification could not mark individual items read, and `Mark all read` never persisted to `notification-pdf-service`. Additionally, `ROLE_EMPLOYEE` lacked Gateway access to `GET /api/v1/notifications`, `PATCH /api/v1/notifications/*/read`, and `POST /api/v1/notifications/mark-all-read`.
  - **Root Cause:** `NotificationStore` (`frontend/src/app/core/state/notification.store.ts`) had no `HrmsApiService` dependency (`load`, `markRead`, `reset`), `AppShellComponent` never hydrated notifications on init, and `SecurityConfig` restricted all `/api/v1/notifications/**` endpoints to admin roles.
- **Resolution / Code Fix Implemented:**
  - Wired `NotificationStore` to `HrmsApiService.getNotifications()`, `markNotificationRead(id)`, and `markAllNotificationsRead(recipient)`, adding `load()`, `markRead()`, `markAllRead()`, `reset()`, and `mapBackendNotification()`, keeping `OFFLINE_INITIAL_ITEMS` only as fallback.
  - Updated `AppShellComponent.ngOnInit()` to call `this.notifStore.load(this.profileStore.profile()?.email)` for authenticated OIDC sessions, made popover rows clickable buttons calling `notifStore.markRead(n.id)` with unread blue dot indicators, and updated `onSignOut()` to call `notifStore.reset()`.
  - Updated `SecurityConfig.java` so `GET /api/v1/notifications/**`, `PATCH /api/v1/notifications/*/read`, and `POST /api/v1/notifications/mark-all-read` (`/read-all`) are `.authenticated()`, while `/send` and `/render-pdf` remain restricted.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-013` — `AuditLog` DTO Field Mismatch & Missing Live Audit Event Emission from Domain Services
- **Jira Ticket:** [`HRMS-E2E-013`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-013) | **Story:** `HRMS-802`, `HRMS-906` | **Severity:** High
- **Original OPEN Details:**
  - **Symptom:** `/admin/ops` audit log table displayed blank columns against `audit-log-service` (`AuditLog` entity returned `auditId`, `createdAt`, `actorId`, `actorRoles`, `correlationId`, while Angular `AuditLogEntry` read `auditEventId`, `timestamp`, `actorUserId`, `actorRole`, `outcome`, `traceId`). Furthermore, live PII unmask, onboarding document generation, and risk audit decisions did not emit audit records to `audit-log-service`.
  - **Root Cause:** `HrmsApiService.getAuditLogs()` lacked DTO field normalization, and `EmployeeController`, `OnboardingDocsService`, and `RiskAuditService` only generated local event IDs/Kafka placeholders without posting to `audit-log-service` (`POST /api/v1/audit/events`).
- **Resolution / Code Fix Implemented:**
  - Updated `HrmsApiService.getAuditLogs()` (`frontend/src/app/features/hrms-api.service.ts`) to map `auditId`->`auditEventId`, `createdAt`->`timestamp`, `actorId`->`actorUserId`, `actorRoles`->`actorRole`, `correlationId`->`traceId`, and default `outcome` (`SUCCESS` / `DENIED`).
  - Added `jackson-databind` dependencies (where missing) and non-blocking HTTP emission to `${AUDIT_LOG_SERVICE_URL}/api/v1/audit/events` (`hrms.audit-log.url`) in `EmployeeController.emitPiiUnmaskAuditEvent()` (`PII_UNMASK`), `OnboardingDocsService.emitAuditEvent()` (`ONBOARDING_DOCS_GENERATED`), and `RiskAuditService.emitAuditEvent()` (`RISK_DECISION_*`), plus `hrms.audit-log.url` config in their `application.yml` files.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-014` — `PayrollScreenComponent` `employeeId` Query Forwarding, `PayrollDataSeeder` & `ENT-01` Standardization
- **Jira Ticket:** [`HRMS-E2E-014`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-014) | **Story:** `HRMS-701`, `HRMS-907`, `HRMS-912` | **Severity:** High
- **Original OPEN Details:**
  - **Symptom:** `PayrollScreenComponent` called `getMyPayslips(year)` without passing `employeeId`, causing `PayrollController` to fall back to `@RequestParam(defaultValue = "EMP1001")` even when logged in as `EMP-0001` or `EMP-3088`; `employerEntityId` defaulted to legacy `'TCSL-IN'`; and `hrms_payroll_db` lacked seeded payslips for key demo accounts across `2025` and `2026`.
  - **Root Cause:** `HrmsApiService.getMyPayslips()` only accepted `year`, `PayrollScreenComponent` defaulted `employerEntityId = 'TCSL-IN'` and had no `2025` demo payslip, and `payroll-statutory-service` lacked a data seeder.
- **Resolution / Code Fix Implemented:**
  - Updated `HrmsApiService.getMyPayslips(year, employeeId?)` and `PayrollScreenComponent.loadPayslips()` to pass `this.userStore.profile()?.employeeId`, updated `employerEntityId = 'ENT-01'`, added `2025-12` demo entry + year filtering, and expanded `*appHasRole` on the batch run section to include `ROLE_FINANCE` and `ROLE_HR_HEAD`.
  - Updated `PayrollController.getMyPayslips()` to resolve `callerEmployeeId` for `ROLE_EMPLOYEE` and reject cross-employee queries with `403`.
  - Added `PayrollDataSeeder.java` seeding `ENT-01`, `ENT-02`, `TCSL-IN`, and 2025/2026 payslips for `EMP-3088`, `EMP-0001`, `EMP1001`, `EMP-0102`, `EMP-0205`, and `EMP-1024`.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-015` — `AdminOpsScreenComponent` Cache RBAC, Split Demo Mode & `CacheEvictResponse`/`CachePolicy` Normalization
- **Jira Ticket:** [`HRMS-E2E-015`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-015) | **Story:** `HRMS-202`, `HRMS-906` | **Severity:** Medium
- **Original OPEN Details:**
  - **Symptom:** On `/admin/ops`, `ROLE_RISK_AUDITOR` / `ROLE_FINANCE` / `ROLE_VP_HEAD` triggered `ngOnInit() -> loadCachePolicies()` (`403 Forbidden`), clobbering the shared `demoMode` flag; `CachePolicy` entity returned `ttlSeconds`/`l1Enabled` without `l1CaffeineTtlSeconds`/`l2RedisTtlSeconds`/`hitRatePercent`; `CachePolicyController` only mapped `/api/v1/cache`; and `onEvictNamespace()` expected `res.namespace` / `res.status` whereas `CachePolicyController.EvictResponse` returned `{ pattern, channel, deletedL2Keys, evictedAt }`, rendering `undefined (undefined)`.
  - **Root Cause:** Unchecked `loadCachePolicies()` call in `ngOnInit()`, single `demoMode` signal, missing dual request mapping `/api/v1/admin/cache` on `CachePolicyController`, and unnormalized DTO fields on `CachePolicy` / `HrmsApiService`.
- **Resolution / Code Fix Implemented:**
  - Updated `AdminOpsScreenComponent` to guard `loadCachePolicies()` in `ngOnInit()` and the template section with `ROLE_SUPER_ADMIN` / `ROLE_HR_HEAD`, split `demoMode` into `computed(() => cacheDemoMode() || auditDemoMode())`, and fall back safely in `onEvictNamespace()` (`res.namespace ?? namespace`, `res.status ?? 'BROADCASTED'`).
  - Added `@RequestMapping({"/api/v1/cache", "/api/v1/admin/cache"})` on `CachePolicyController`, `@JsonGetter` projections (`l1CaffeineTtlSeconds`, `l2RedisTtlSeconds`, `hitRatePercent`) on `CachePolicy.java`, and defensive field mapping in `HrmsApiService.getCachePolicies()` and `CacheEvictResponse`.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-016` — `AppShellComponent` Profile Persistence, Role-Switch Redirect, `SCR-05` Visibility & Logout Cleanup
- **Jira Ticket:** [`HRMS-E2E-016`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-016) | **Story:** `HRMS-903`, `HRMS-904`, `HRMS-908` | **Severity:** Medium
- **Original OPEN Details:**
  - **Symptom:** Saving **Manage Account** or **Change Photo** in `AppShellComponent` only mutated the in-memory `UserProfileStore` and did not persist to `PUT /api/v1/iam/me`; switching preview role via `#header-role-select` while on an unauthorized route left the user on that route; `SCR-05` was hidden from `ROLE_VP_HEAD` in the sidebar despite route/backend access; and `onSignOut()` left `sessionTimeout` timer and `notifStore` items alive.
  - **Root Cause:** `AppShellComponent` lacked `HrmsApiService.updateMyProfile()` calls, `onRoleSwitch()` lacked route authorization check + redirect, `NAV_ITEMS` omitted `ROLE_VP_HEAD` on `SCR-05`, and `onSignOut()` did not invoke `sessionTimeout.stop()` or `notifStore.reset()`.
- **Resolution / Code Fix Implemented:**
  - Updated `AppShellComponent.saveManageAccount()` and `saveAvatar()` to persist via `firstValueFrom(this.api.updateMyProfile(...))` when not in demo session.
  - Updated `onRoleSwitch()` to redirect to `this.profileStore.defaultDashboardRoute()` if `!this.profileStore.hasRole(active.roles)`.
  - Added `ROLE_VP_HEAD` to `SCR-05` in `NAV_ITEMS`, added `takeUntilDestroyed` on `router.events`, and added `sessionTimeout.stop()` + `notifStore.reset()` in `onSignOut()`.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-017` — `LoginScreenComponent` Quick-Login Production Build & Host Exposure Guard (`HRMS-909`)
- **Jira Ticket:** [`HRMS-E2E-017`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-017) | **Story:** `HRMS-902`, `HRMS-909` | **Severity:** High
- **Original OPEN Details:**
  - **Symptom:** `LoginScreenComponent` (`SCR-01`) unconditionally rendered `QUICK LOGIN (LOCAL DEV / UI VALIDATION)` buttons in all builds/environments, violating `01-frontend-requirement-and-ux-spec.md` (`HRMS-909`) and risking exposure of quick-login bypass on non-local/production deployments; additionally, demo quick-login state did not survive reload during local dev validation.
  - **Root Cause:** `LoginScreenComponent` had no environment or hostname flag gating the Quick-Login block, and `frontend/src/environments/` did not exist.
- **Resolution / Code Fix Implemented:**
  - Created `frontend/src/environments/environment.ts` (`enableQuickLogin: true`) and `frontend/src/environments/environment.prod.ts` (`enableQuickLogin: false`) and configured `fileReplacements` in `frontend/angular.json` for `production` builds (the default Docker build target).
  - Updated `LoginScreenComponent` (`showQuickLogin = environment.enableQuickLogin`), `KeycloakAuthService` (`DEMO_ROLE_KEY` gated on `environment.enableQuickLogin`), and `UserProfileStore` (`hrms_demo_role` restoration gated on `environment.enableQuickLogin`).
  - *Note for `/browser` Verification:* Verify production Docker container (`http://localhost:4200/login`) hides Quick-Login controls (`showQuickLogin === false`); confirm whether an additional runtime `window.location.hostname` check (`localhost` / `127.0.0.1`) is also needed for dev-server builds served on non-local hosts.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`

### `ISSUE-018` — `infra/docker-compose.yml` Missing `AUDIT_LOG_SERVICE_URL`, Gateway Keycloak URIs & MinIO S3 Env Vars
- **Jira Ticket:** [`HRMS-E2E-018`](./JIRA_E2E_ISSUE_TICKETS.md#hrms-e2e-018) | **Story:** `HRMS-101`, `HRMS-602`, `HRMS-802` | **Severity:** High
- **Original OPEN Details:**
  - **Symptom:** Backend services running via `infra/docker-compose.yml` lacked `AUDIT_LOG_SERVICE_URL` in shared `x-backend-environment`, `notification-pdf-service` lacked `S3_ENDPOINT`/`S3_ACCESS_KEY`/`S3_SECRET_KEY`/`S3_BUCKET` for MinIO archival, and `api-gateway` in compose lacked `SPRING_PROFILES_ACTIVE: docker` and had mismatched `KEYCLOAK_ISSUER_URI` / `KEYCLOAK_JWKS_URI` (`host.docker.internal:8180` vs browser issuer `http://localhost:8180/realms/hrms-enterprise` and internal `http://keycloak:8080`).
  - **Root Cause:** Environment variables were omitted from `infra/docker-compose.yml` anchors and service definitions.
- **Resolution / Code Fix Implemented:**
  - Updated `infra/docker-compose.yml`:
    - Added `AUDIT_LOG_SERVICE_URL: http://audit-log-service:8089` to `x-backend-environment`.
    - Set `SPRING_PROFILES_ACTIVE: docker`, `KEYCLOAK_ISSUER_URI: http://localhost:8180/realms/hrms-enterprise`, and `KEYCLOAK_JWKS_URI: http://keycloak:8080/realms/hrms-enterprise/protocol/openid-connect/certs` on `api-gateway`.
    - Added `S3_ENDPOINT: http://minio:9000`, `S3_ACCESS_KEY: hrms_minio_admin`, `S3_SECRET_KEY: ${RUSTFS_SECRET_KEY:-hrms_dev_minio_password}`, and `S3_BUCKET: hrms-onboarding-docs` on `notification-pdf-service`.
- **Verification Status:** `FIX IMPLEMENTED — PENDING LIVE /browser E2E VERIFICATION`
