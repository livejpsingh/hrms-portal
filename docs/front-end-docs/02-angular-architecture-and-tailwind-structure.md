# 02 — Angular Architecture, Folder Structure & Tailwind CSS Design System

> **Backend References**: [01-architecture-and-hld.md](../01-architecture-and-hld.md), [02-lld-services-and-data.md](../02-lld-services-and-data.md).

---

## 1. Modular Angular Folder Structure

The workspace enforces strict separation between **Screens (routable page shells)**, **Features (domain smart components & services)**, **Styles (uniform Tailwind CSS)**, **Core (SSO, HTTP interceptors, RBAC)**, and **Shared (stateless UI primitives)**.

```text
hrms-portal-ui/
├── tailwind.config.js                  # Uniform enterprise design tokens
├── postcss.config.js
├── src/
│   ├── styles/                         # <-- Dedicated CSS / Tailwind subfolder
│   │   ├── tailwind.css                # @tailwind base/components/utilities
│   │   ├── _tokens.css                 # CSS variables (brand, status, spacing)
│   │   ├── _components.css             # Uniform @layer components (btn, card, badge, table)
│   │   └── _print.css                  # Print styles for payslips/letters
│   └── app/
│       ├── core/                       # Singleton services, Auth, Interceptors, Guards
│       │   ├── auth/
│       │   │   ├── keycloak-auth.service.ts    # OIDC PKCE + SAML 2.0 broker redirect
│       │   │   ├── auth.guard.ts               # Redirects unauthenticated -> /login
│       │   │   ├── rbac.guard.ts               # Route-level role check
│       │   │   └── session-timeout.service.ts  # 15-min idle logout (Compliance)
│       │   ├── interceptors/
│       │   │   ├── jwt-auth.interceptor.ts     # Attaches Bearer JWT + X-Trace-Id
│       │   │   └── error-audit.interceptor.ts  # Global 401/403/429/5xx handler
│       │   └── state/
│       │       └── user-profile.store.ts       # Angular Signals store for RBAC & profile
│       ├── shared/                     # Reusable stateless Tailwind UI components
│       │   ├── components/
│       │   │   ├── app-shell/                  # Sidebar + Topbar + Breadcrumbs
│       │   │   ├── data-table/                 # Paginated, sortable Tailwind table
│       │   │   ├── status-badge/               # GREEN/AMBER/RED/CLEARED badges
│       │   │   ├── pii-masked-field/           # Masked PAN/Bank with audit-logged reveal
│       │   │   └── maker-checker-modal/        # 4-eyes approval confirmation dialog
│       │   └── directives/
│       │       └── has-role.directive.ts       # *appHasRole="['ROLE_RISK_AUDITOR']"
│       ├── screens/                    # <-- Dedicated Screens (Routable Page Containers)
│       │   ├── login-screen/                   # SCR-01: Single SSO Login Page
│       │   ├── user-dashboard-screen/          # SCR-02: Employee Self-Service Dashboard
│       │   ├── admin-dashboard-screen/         # SCR-03: Admin/HR/Ops Dashboard
│       │   ├── recruitment-screen/             # SCR-04, SCR-05
│       │   ├── risk-audit-screen/              # SCR-06
│       │   ├── bgv-screen/                     # SCR-07
│       │   ├── onboarding-docs-screen/         # SCR-08
│       │   ├── employee-master-screen/         # SCR-09
│       │   ├── payroll-screen/                 # SCR-10, SCR-11
│       │   ├── time-attendance-screen/         # SCR-12
│       │   ├── offboarding-fnf-screen/         # SCR-13
│       │   └── admin-ops-screen/               # SCR-14 (Cache), SCR-15 (Audit Logs)
│       └── features/                   # <-- Dedicated Feature Modules (Domain Logic + API)
│           ├── iam/
│           ├── recruitment/
│           ├── risk-audit/
│           ├── bgv/
│           ├── onboarding-docs/
│           ├── employee-master/
│           ├── payroll-statutory/
│           ├── time-attendance/
│           ├── offboarding-fnf/
│           └── cache-audit-admin/
```

---

## 2. Uniform Tailwind CSS Design System (`src/styles/`)

All screens and components **must** use the uniform Tailwind CSS utility classes and `@layer components` definitions—no ad-hoc inline styles or competing CSS frameworks.

### `tailwind.config.js` Enterprise Tokens
- **Brand Palette**:
  - `primary`: `#1E3A8A` (Enterprise Navy), `primary-hover`: `#1D4ED8`
  - `surface`: `#F8FAFC` (App Canvas), `card`: `#FFFFFF`, `border`: `#E2E8F0`
  - `status-green`: `#15803D` (Cleared / BGV Green / Paid)
  - `status-amber`: `#B45309` (Pending Checker / BGV Amber)
  - `status-red`: `#B91C1C` (Blocked / BGV Red / High Risk)
- **Typography**: `Inter` / `system-ui` for UI; `JetBrains Mono` for `employee_id`, `PAN`, `UAN`, `TAN`, `trace_id`, and `sha256_checksum`.

### Uniform Component Classes (`src/styles/_components.css`)
- `.hrms-card`: `bg-white border border-slate-200 rounded-xl shadow-sm p-6`
- `.hrms-btn-primary`: `bg-blue-900 hover:bg-blue-800 text-white font-medium px-4 py-2 rounded-lg transition disabled:opacity-50`
- `.hrms-btn-danger`: `bg-red-700 hover:bg-red-800 text-white font-medium px-4 py-2 rounded-lg`
- `.hrms-table-header`: `bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200`
- `.hrms-badge-green` / `.hrms-badge-amber` / `.hrms-badge-red`: Uniform pill badges used across BGV, Risk Audit, Timesheets, and Payroll.

---

## 3. Lazy Routing & RBAC Enforcement (`app.routes.ts`)

- `/` -> redirects to `/login` (if unauthenticated) or role-appropriate dashboard (if authenticated).
- `/login` -> `LoginScreenComponent` (the **only** unauthenticated screen).
- `/auth/callback` -> processes OIDC PKCE code exchange, hydrates `UserProfileStore`, and routes to `/dashboard/admin` or `/dashboard/user`.
- All feature screens under `/dashboard`, `/recruitment`, `/risk-audit`, `/bgv`, `/onboarding`, `/employees`, `/payroll`, `/time`, `/offboarding`, `/admin` are **lazy-loaded** (`loadComponent` / `loadChildren`) and protected by `canActivate: [authGuard, rbacGuard]`.
