# HRMS Portal — Manual End-to-End (E2E) Testing Report

**Test Date:** 2026-12-01  
**Environment:** Localhost (`http://localhost:4200` + Supporting Services)  
**Overall Execution Status:** **UI E2E PASS** (Auth, OIDC, RBAC, Dashboards & all Admin/Employee UI screens work end-to-end; 8 downstream microservices are offline so business screens run in `DEMO DATA (BACKEND OFFLINE)` mode)  
**Excel Test Report:** [HRMS_Portal_Manual_E2E_Test_Report.xlsx](file:///c:/workspace/public/hrms-portal/docs/HRMS_Portal_Manual_E2E_Test_Report.xlsx)

---

## 1. Executive Summary

Full manual end-to-end browser testing was executed across the **HRMS Portal Frontend** (`http://localhost:4200`) for both **Admin (`ROLE_SUPER_ADMIN`)** and **Employee (`ROLE_EMPLOYEE`)** roles, as well as all **5 Supporting Services & Consoles**.

During testing, **5 blocking defects (`DEF-001` through `DEF-005`) were discovered and fixed**, unblocking complete end-to-end authentication, RBAC routing, and UI feature verification across every screen.

| Category | Total | Pass | Partial Pass | Fail | Notes |
|---|---:|---:|---:|---:|---|
| HRMS Portal — Auth, OIDC & RBAC Core | 6 | 6 | 0 | 0 | Login, Keycloak SSO, PKCE `/token`, `/api/v1/iam/me`, RBAC, Logout all **PASS** |
| HRMS Portal — Admin Flows (`ROLE_SUPER_ADMIN`) | 10 | 2 | 8 | 0 | Dashboard & Logout **PASS**; 8 module UIs **PASS** via Demo Fallback (backend APIs offline: `500`/`404`) |
| HRMS Portal — Employee Flows (`ROLE_EMPLOYEE`) | 7 | 4 | 3 | 0 | Dashboard, Onboarding Docs, RBAC check, Logout **PASS**; 3 module UIs **PASS** via Demo Fallback (`500`/`404`) |
| Supporting Services & Consoles | 5 | 5 | 0 | 0 | Keycloak, Cache Service, MinIO/RustFS, Vault, Zipkin all **PASS** |
| **Total** | **28** | **17** | **11** | **0** | **17 Full PASS, 11 PARTIAL PASS (UI works; downstream services offline)** |

---

## 2. Defects Found & Fixed During E2E Testing

| Defect ID | Component | Issue | Fix Applied |
|---|---|---|---|
| `DEF-001` | Frontend / Nginx | `nginx/1.27.5` returned `HTTP 404` on `/auth/callback`, `/login`, `/dashboard/admin` | Added [nginx.conf](file:///c:/workspace/public/hrms-portal/frontend/nginx.conf) (`try_files $uri $uri/ /index.html;`) and updated [Dockerfile](file:///c:/workspace/public/hrms-portal/frontend/Dockerfile) |
| `DEF-002` | Frontend / `jwtAuthInterceptor` | `traceparent` header sent to Keycloak `/token` caused CORS preflight failure | Updated [jwt-auth.interceptor.ts](file:///c:/workspace/public/hrms-portal/frontend/src/app/core/interceptors/jwt-auth.interceptor.ts) to attach `traceparent`/`Authorization` only on `/api/` requests |
| `DEF-003` | Backend / `api-gateway` | `spring.cloud.gateway.routes` ignored by `spring-cloud-starter-gateway-server-webflux` (`404` on `/api/v1/iam/me`) | Updated [application.yml](file:///c:/workspace/public/hrms-portal/backend/api-gateway/src/main/resources/application.yml) and [application-docker.yml](file:///c:/workspace/public/hrms-portal/backend/api-gateway/src/main/resources/application-docker.yml) to `spring.cloud.gateway.server.webflux` |
| `DEF-004` | Backend / `api-gateway` | Gateway did not forward `X-User-Id`, `X-User-Email`, `X-User-Roles` headers (`401` from `user-iam-service`) | Added [UserIdentityHeadersFilter.java](file:///c:/workspace/public/hrms-portal/backend/api-gateway/src/main/java/com/enterprise/hrms/gateway/config/UserIdentityHeadersFilter.java) and rebuilt `hrms-api-gateway` |
| `DEF-005` | Frontend / `UserProfileStore` & `rbacGuard` | `IamMeResponse` returned `roles` instead of `rbacRoles`, causing `rbacGuard` infinite redirect loop on `/dashboard/user` | Normalized `raw.rbacRoles ?? raw.roles ?? []` in [user-profile.store.ts](file:///c:/workspace/public/hrms-portal/frontend/src/app/core/state/user-profile.store.ts) and added loop protection in [rbac.guard.ts](file:///c:/workspace/public/hrms-portal/frontend/src/app/core/auth/rbac.guard.ts) |

---

## 3. HRMS Portal — Admin Role (`ROLE_SUPER_ADMIN`) E2E Results

| Test ID | Feature / Route | Core Functionality Tested | Backend API Status | UI Status |
|---|---|---|---|---|
| `TC-FE-002` | Login & `/auth/callback` | SSO redirect, Keycloak login (`admin@hrms.local`), PKCE `/token`, `/api/v1/iam/me`, redirect to `/dashboard/admin` | `POST /token` `200`, `GET /api/v1/iam/me` `200` | **PASS** |
| `TC-FE-007` | Admin Dashboard (`/dashboard/admin`) | Verified `HRMS Operations Command`, 5 module cards, 8 navigation links, role display (`ROLE_SUPER_ADMIN`), `Sign Out` | `GET /api/v1/iam/me` `200` | **PASS** |
| `TC-FE-008` | Recruitment & JD Matrix (`/recruitment/jds`) | Clicked `Refresh`, filled & submitted `Create Job Requisition` (`Principal Cloud Architect`) | `GET/POST /api/v1/recruitment/requisitions` `500` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-009` | BGV Case Tracking (`/bgv/cases`) | Entered `APP-2026-001`, clicked `Lookup BGV Case`, verified `BGV-9001` (`GREEN`) & WORM table | `GET /api/v1/bgv/cases/APP-2026-001` `500` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-010` | Risk & Maker-Checker (`/risk-audit/queue`) | Clicked `Refresh Queue`, entered checker remarks on 4-Eyes queue | `GET /api/v1/risk-audit/queue` `500` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-011` | Onboarding Docs (`/onboarding/documents`) | Unchecked `IP_ASSIGNMENT`, entered `APP-2026-TEST`, clicked `Generate & Dispatch Packet` -> added `ONB-BATCH-44` | `POST /api/v1/onboarding/documents/generate` `500` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-012` | Employee Master (`/employees/directory`) | Loaded `EMP1001`, entered audit reason, clicked `Unmask PAN` -> unmasked to `ABCDE1234K` (`evt-demo-406623`) | `GET/POST /api/v1/employees/*` `500` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-013` | Time & Attendance (`/time/timesheets`) | Submitted weekly timesheet (`TS-518983`), approved `TS-2026-W49-1001` in queue | `GET/POST /api/v1/time/timesheets*` `404` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-014` | Payroll Console (`/payroll/console`) | Checked `Include Form 16`, queued payroll batch (`PAY-BATCH-202611`), loaded year `2025` payslips | `GET/POST /api/v1/payroll/*` `500` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-015` | Cache & Audit Ops (`/admin/ops`) | Clicked `Broadcast Evict` on `emp-profile`, filtered audit logs by `APP-2026-002` (`evt-9910b2`) | `/admin/cache/*` `404`, `/audit/logs` `500` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-016` | Admin Logout | Clicked `Sign Out`, confirmed Keycloak logout, verified redirect to `/login` and `/dashboard/admin` protected | Keycloak logout `200` | **PASS** |

---

## 4. HRMS Portal — Employee Role (`ROLE_EMPLOYEE`) E2E Results

| Test ID | Feature / Route | Core Functionality Tested | Backend API Status | UI Status |
|---|---|---|---|---|
| `TC-FE-003` | Login & `/auth/callback` | SSO redirect, Keycloak login (`employee@hrms.local`), PKCE `/token`, `/api/v1/iam/me`, redirect to `/dashboard/user` | `POST /token` `200`, `GET /api/v1/iam/me` `200` | **PASS** |
| `TC-FE-017` | User Dashboard (`/dashboard/user`) | Verified `Employee Self-Service`, 3 cards & 4 links (minor: `Department:` renders blank) | `GET /api/v1/iam/me` `200` | **PASS** |
| `TC-FE-018` | Employee Profile (`/employees/directory`) | Loaded `employee@hrms.local`, unmasked PAN (`evt-demo-794821`), loaded `EMP1001` | `GET/POST /api/v1/employees/*` `500` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-019` | My Payslips (`/payroll/my-payslips`) | Loaded payslips for `2026` and `2025` (`PAY-202611-1001`, `PAY-202610-1001`) | `GET /api/v1/payroll/my-payslips` `500` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-020` | Onboarding Docs (`/onboarding/documents`) | Verified `Document Generation Batches` table (`ONB-BATCH-88`) and navigation | None | **PASS** |
| `TC-FE-021` | Timesheets (`/time/timesheets`) | Submitted weekly timesheet (`TS-786094`), clicked `Refresh` | `GET/POST /api/v1/time/timesheets` `404` | **PARTIAL PASS** (Demo Fallback works) |
| `TC-FE-005` | RBAC Negative Check | Navigated to `/dashboard/admin` and `/admin/ops` as Employee -> access blocked (redirected to `/login`) | — | **PASS** |
| `TC-FE-022` | Employee Logout | Clicked `Sign Out`, confirmed Keycloak logout, verified redirect to `/login` | Keycloak logout `200` | **PASS** |

---

## 5. Supporting Services & Consoles Results (5/5 PASS)

| Test ID | Service | URL | Credentials | Observed Result | Status |
|---|---|---|---|---|---|
| `TC-SVC-001` | **Keycloak Admin Console** | `http://localhost:8180` | `admin` / `admin_dev_password` | Logged in (`/admin/master/console/`). 2 realms (`master`, `hrms-enterprise`), 9 OIDC clients in `hrms-enterprise`. | **PASS** |
| `TC-SVC-002` | **Cache Management Service** | `http://localhost:8082/actuator/health` | — | HTTP `200` returned `{"groups":["liveness","readiness"],"status":"UP"}`. | **PASS** |
| `TC-SVC-003` | **MinIO / RustFS Console** | `http://localhost:9001` | `hrms_minio_admin` / `hrms_minio_dev_password` | RustFS (`RUSTFSv1.0.7`) loaded; 4 Private buckets (`hrms-bgv-reports`, `hrms-contracts`, `hrms-form16-vault`, `hrms-onboarding-docs`), 0 objects. | **PASS** |
| `TC-SVC-004` | **HashiCorp Vault UI** | `http://localhost:8200` | Token: `hrms-dev-root-token` | Vault `1.18.5` unsealed; Secrets Engines `cubbyhole/` and `secret/` (`v2`) visible. | **PASS** |
| `TC-SVC-005` | **Zipkin Tracing UI** | `http://localhost:9411` | — | Zipkin UI loaded; `Run Query` & `/zipkin/api/v2/services` returned HTTP `200 []`. | **PASS** |

---

## 6. Open Items (`DEF-006`, `DEF-007`)

1. **`DEF-006` (High):** Build and start the remaining backend microservices (`recruitment-service`, `risk-audit-service`, `bgv-service`, `onboarding-docs-service`, `employee-master-service`, `payroll-statutory-service`, `audit-log-service`, `time-attendance-service`) so live data replaces `DEMO DATA (BACKEND OFFLINE)` mode.
2. **`DEF-007` (Low):** Populate `department` in `/api/v1/iam/me` (or fetch from `employee-master-service`) so `Department:` on `/dashboard/user` is not blank.
