# HRMS Portal — Manual End-to-End (E2E) Testing Report

**Test Date:** 2026-12-01  
**Environment:** Localhost (`http://localhost:4200` + Supporting Services)  
**Overall Execution Status:** **PARTIAL / BLOCKED AT `/api/v1/iam/me`** (Supporting Services: **5/5 PASS**; Frontend SPA Routing & Keycloak OIDC Token Exchange: **PASS**; Post-Login Features: **Blocked because `api-gateway` & backend services are not running**)  
**Excel Test Report:** [HRMS_Portal_Manual_E2E_Test_Report.xlsx](file:///c:/workspace/public/hrms-portal/docs/HRMS_Portal_Manual_E2E_Test_Report.xlsx)

---

## 1. Executive Summary

Manual end-to-end testing was executed in a live browser across the **HRMS Portal Frontend** (`http://localhost:4200`) and all **5 Supporting Services & Consoles**. During testing, two frontend blockers were identified and fixed (`DEF-001` Nginx 404 on SPA routes and `DEF-002` `traceparent` CORS preflight failure on Keycloak `/token`), which unblocked Keycloak OIDC PKCE authentication. Testing is now blocked at the next step (`GET /api/v1/iam/me`) because the backend microservices (`api-gateway`, `user-iam-service`, etc.) are not running in Docker.

| Category | Total | Pass | Fail | Blocked | Notes |
|---|---:|---:|---:|---:|---|
| HRMS Portal — Auth, SPA Routing & OIDC | 6 | 5 | 1 | 0 | Root `/`, `/login`, `/dashboard/admin` guard, Keycloak redirect, and `/token` PKCE exchange all **PASS**; `/api/v1/iam/me` fails (`DEF-003`) |
| HRMS Portal — Admin Flows (`ROLE_SUPER_ADMIN`) | 8 | 0 | 0 | 8 | Blocked by `/api/v1/iam/me` failure (`DEF-003`) |
| HRMS Portal — Employee Flows (`ROLE_EMPLOYEE`) | 6 | 0 | 0 | 6 | Blocked by `/api/v1/iam/me` failure (`DEF-003`) |
| Supporting Services & Consoles | 5 | 5 | 0 | 0 | All 5 services reachable, healthy, and authenticated |
| **Total** | **25** | **10** | **1** | **14** | **10 Passed, 1 Failed (`DEF-003`), 14 Blocked** |

---

## 2. Issues Found & Fixed During Testing

### Fixed: `DEF-001` — Nginx 404 on Angular SPA Routes
- **Issue:** `nginx/1.27.5` returned `HTTP 404 Not Found` for `/auth/callback`, `/login`, and `/dashboard/admin`.
- **Fix Applied:** Added [nginx.conf](file:///c:/workspace/public/hrms-portal/frontend/nginx.conf) with `try_files $uri $uri/ /index.html;` and updated [Dockerfile](file:///c:/workspace/public/hrms-portal/frontend/Dockerfile).
- **Verification:** Rebuilt `hrms-frontend` and verified `/auth/callback`, `/login`, and `/dashboard/admin` all return `HTTP 200` and route via Angular.

### Fixed: `DEF-002` — `traceparent` CORS Preflight Failure on Keycloak `/token`
- **Issue:** `jwtAuthInterceptor` attached `traceparent` to all `HttpClient` requests, including `POST http://localhost:8180/realms/hrms-enterprise/protocol/openid-connect/token`, which Keycloak rejected in CORS preflight (`net::ERR_FAILED`).
- **Fix Applied:** Updated [jwt-auth.interceptor.ts](file:///c:/workspace/public/hrms-portal/frontend/src/app/core/interceptors/jwt-auth.interceptor.ts) so `traceparent` and `Authorization` are only attached to internal `/api/` requests.
- **Verification:** Rebuilt `hrms-frontend` and verified `POST .../protocol/openid-connect/token` now succeeds with **`HTTP 200 OK`** (`application/json`).

---

## 3. Current Blocker (`DEF-003`) — Backend API Gateway / Services Not Running

- **Component:** Backend API Gateway (`api-gateway`) & Microservices + Nginx `/api/` Proxy
- **Severity:** Critical (Blocker)
- **Observation:**
  - After Keycloak OIDC token exchange succeeds (`200 OK`), `/auth/callback` calls `GET http://localhost:4200/api/v1/iam/me`.
  - `docker ps` confirms that only `hrms-cache-management-service` (port `8082`) and infrastructure containers (`postgres`, `redis`, `kafka`, `keycloak`, `vault`, `minio`, `zipkin`, `otel-collector`) are running; `api-gateway`, `user-iam-service`, and the remaining 8 backend services in `backend/` are **not running**, and `frontend/nginx.conf` has no `/api/` proxy rule.
  - Because no backend handles `/api/v1/iam/me`, Nginx returns `index.html` (`text/html`) instead of JSON, causing `/auth/callback` to display **"Authentication Failed — Failed to complete SSO authentication."**
- **Recommended Fix:**
  1. Start `api-gateway` and the backend microservices (`user-iam-service`, `employee-master-service`, `recruitment-service`, `bgv-service`, `onboarding-docs-service`, `payroll-statutory-service`, `risk-audit-service`, `audit-log-service`).
  2. Add a `location /api/ { proxy_pass http://api-gateway:8080; ... }` block to [nginx.conf](file:///c:/workspace/public/hrms-portal/frontend/nginx.conf) (pointing to the running gateway container/host).

---

## 4. HRMS Portal Frontend Test Results (`http://localhost:4200`)

### 4.1 Authentication, SPA Routing & OIDC Flow

| Test ID | Feature / Route | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| `TC-FE-001` | Landing Page (`/`) | Loads Angular SPA and routes to `/login` | HTTP `200`; routed to `/login` (`Enterprise HRMS Portal`) with `Sign in with SSO` button | **PASS** |
| `TC-FE-002` | Direct Route (`/login`) | Serves SPA and renders `LoginScreenComponent` | HTTP `200` after `DEF-001` fix; renders `LoginScreenComponent` | **PASS** |
| `TC-FE-003` | Unauthenticated Guard (`/dashboard/admin`) | Serves SPA and redirects to `/login` | HTTP `200` after `DEF-001` fix; `authGuard` redirects to `/login` | **PASS** |
| `TC-FE-004` | Keycloak SSO Redirect | Clicking `Sign in with SSO` opens Keycloak login | Redirected to `http://localhost:8180/realms/hrms-enterprise/protocol/openid-connect/auth` (`HTTP 200`) | **PASS** |
| `TC-FE-005` | OIDC PKCE Token Exchange (`/token`) | `/auth/callback` exchanges code for tokens via Keycloak | `POST .../protocol/openid-connect/token` succeeded with **`HTTP 200 OK`** (`application/json`) after `DEF-002` fix | **PASS** |
| `TC-FE-006` | IAM User Profile (`GET /api/v1/iam/me`) | Returns authenticated user profile & RBAC roles JSON | Returned `index.html` (`text/html`) because `api-gateway`/`user-iam-service` are not running; UI shows `Authentication Failed` | **FAIL (Blocker)** |

### 4.2 Admin Role E2E Scope (`ROLE_SUPER_ADMIN` — `admin@hrms.local`)

All post-login Admin routes defined in [app.routes.ts](file:///c:/workspace/public/hrms-portal/frontend/src/app/app.routes.ts) are **BLOCKED** by `TC-FE-006` (`DEF-003`):

| Test ID | Route | Target Component | Status |
|---|---|---|---|
| `TC-FE-007` | `/dashboard/admin` | `AdminDashboardScreenComponent` | **BLOCKED** |
| `TC-FE-008` | `/recruitment/jds` | `RecruitmentScreenComponent` | **BLOCKED** |
| `TC-FE-009` | `/risk-audit/queue` | `RiskAuditScreenComponent` | **BLOCKED** |
| `TC-FE-010` | `/bgv/cases` | `BgvScreenComponent` | **BLOCKED** |
| `TC-FE-011` | `/onboarding/documents` | `OnboardingDocsScreenComponent` | **BLOCKED** |
| `TC-FE-012` | `/employees/directory` | `EmployeeMasterScreenComponent` | **BLOCKED** |
| `TC-FE-013` | `/payroll/console` | `PayrollScreenComponent` | **BLOCKED** |
| `TC-FE-014` | `/admin/ops` | `AdminOpsScreenComponent` | **BLOCKED** |

### 4.3 Employee Role E2E Scope (`ROLE_EMPLOYEE` — `employee@hrms.local`)

All post-login Employee routes defined in [app.routes.ts](file:///c:/workspace/public/hrms-portal/frontend/src/app/app.routes.ts) are **BLOCKED** by `TC-FE-006` (`DEF-003`):

| Test ID | Route | Target Component | Status |
|---|---|---|---|
| `TC-FE-015` | `/auth/callback` (Employee Login) | `AuthCallbackComponent` | **BLOCKED** |
| `TC-FE-016` | `/dashboard/user` | `UserDashboardScreenComponent` | **BLOCKED** |
| `TC-FE-017` | `/onboarding/documents` | `OnboardingDocsScreenComponent` | **BLOCKED** |
| `TC-FE-018` | `/employees/directory` | `EmployeeMasterScreenComponent` | **BLOCKED** |
| `TC-FE-019` | `/payroll/my-payslips` | `PayrollScreenComponent` | **BLOCKED** |
| `TC-FE-020` | `/dashboard/admin` (RBAC Negative Test) | `rbacGuard` | **BLOCKED** |

---

## 5. Supporting Services & Consoles Test Results

All 5 supporting services were reachable and verified in the browser:

| Test ID | Service | URL | Credentials | Observed Result | Status |
|---|---|---|---|---|---|
| `TC-SVC-001` | **Keycloak Admin Console** | `http://localhost:8180` | `admin` / `admin_dev_password` | Login succeeded (`/admin/master/console/`). 2 realms visible (`master`, `hrms-enterprise`). `hrms-enterprise` has 9 OIDC clients (`account`, `account-console`, `admin-cli`, `broker`, `hrms-angular-spa`, `hrms-api-gateway`, `hrms-b2b-client`, `realm-management`, `security-admin-console`). | **PASS** |
| `TC-SVC-002` | **Cache Management Service** | `http://localhost:8082/actuator/health` | — | HTTP `200` returned `{"groups":["liveness","readiness"],"status":"UP"}`. | **PASS** |
| `TC-SVC-003` | **MinIO / RustFS Console** | `http://localhost:9001` | `hrms_minio_admin` / `hrms_minio_dev_password` | Login succeeded (`RUSTFSv1.0.7`). 4 Private buckets visible (`hrms-bgv-reports`, `hrms-contracts`, `hrms-form16-vault`, `hrms-onboarding-docs`), each with `0` objects (`0 B`). | **PASS** |
| `TC-SVC-004` | **HashiCorp Vault UI** | `http://localhost:8200` | Token: `hrms-dev-root-token` | Token login succeeded (Vault `1.18.5`, initialized & unsealed). Secrets Engines lists `cubbyhole/` and `secret/` (`v2 kv_fc83b423`). | **PASS** |
| `TC-SVC-005` | **Zipkin Tracing UI** | `http://localhost:9411` | — | Zipkin UI loaded (`/zipkin/`). `Run Query` (`GET /zipkin/api/v2/traces`) and `GET /zipkin/api/v2/services` returned HTTP `200 []` (0 services/traces currently recorded). | **PASS** |
