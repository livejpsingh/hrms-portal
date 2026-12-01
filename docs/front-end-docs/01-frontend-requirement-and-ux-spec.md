# 01 — Frontend Requirement Understanding & UX Specification

> **Backend References**: [00-requirement-understanding-and-gaps.md](../00-requirement-understanding-and-gaps.md) (`FR-01`–`FR-15`), [03-sequence-diagrams.md](../03-sequence-diagrams.md) (Diagram 1).

---

## 1. Single-Screen Login & Keycloak SSO Entry Flow

The Angular application intentionally exposes **only ONE public entry screen**: the **Login Screen** (`/login`). There are no local username/password forms in Angular.

```mermaid
flowchart LR
    A["User visits / or /login"] --> B["Single Login Screen<br/>(Enterprise Branding + 'Sign in with SSO' Button)"]
    B -->|Click Login| C["Redirect to Keycloak<br/>(OAuth 2.0 + PKCE)"]
    C --> D{"Auth Method"}
    D -->|Corporate AD / Okta| E["SAML 2.0 Federation"]
    D -->|Direct Keycloak| F["Keycloak Credentials + MFA"]
    E & F --> G["Callback /auth/callback<br/>(Exchange Code for JWT)"]
    G --> H["Load User Profile + RBAC Roles<br/>(/api/v1/iam/me)"]
    H --> I{"Role-Based Redirect"}
    I -->|Admin / HR / Auditor / Payroll| J["Admin & Ops Dashboard<br/>(/dashboard/admin)"]
    I -->|Employee / Manager| K["Employee Self-Service Dashboard<br/>(/dashboard/user)"]
```

### Key UX Rules:
1. **Unauthenticated Access**: Any route other than `/login` and `/auth/callback` is blocked by `AuthGuard` and redirects to `/login`.
2. **Post-Login RBAC Hydration**: Immediately after Keycloak returns the OIDC token, Angular calls `GET /api/v1/iam/me` (via API Gateway -> `user-iam-service`) to fetch the user's profile, `employer_entity_id`, `rbac_roles`, and UI menu permissions.
3. **Dynamic Sidebar & Dashboard**: Navigation items, action buttons (e.g., Maker vs Checker), and dashboard widgets render strictly based on `rbac_roles`.

---

## 2. Role-Based Dashboards & Feature-to-Screen Mapping

| Role (`Keycloak`) | Default Landing Dashboard | Accessible Screens & Features |
| :--- | :--- | :--- |
| `ROLE_EMPLOYEE` | **User Dashboard** (`/dashboard/user`) | My Profile (masked PII), Payslips & Form 16, Offer/Joining/NDA Vault, Timesheets & Leave, Resignation/Offboarding |
| `ROLE_MANAGER` | **User + Team Dashboard** (`/dashboard/user`) | All Employee screens + Team Allocation (Bench/Billable), Timesheet & Leave Approvals |
| `ROLE_HR_RECRUITER` | **Admin Dashboard** (`/dashboard/admin`) | Job Requisitions & JD Matrix, Candidate Pipeline, Trigger Pre-Onboarding & BGV |
| `ROLE_RISK_AUDITOR` | **Admin Dashboard** (`/dashboard/admin`) | Pre-Onboarding Risk Queue, JD Match Diff, BGV Red/Amber Exceptions, Maker-Checker Sign-Off, Immutable Audit Viewer |
| `ROLE_HR_OPS` | **Admin Dashboard** (`/dashboard/admin`) | Offer/Joining/Appointment/NDA Generator, e-Sign Tracker, Employee Master Activation, Bench/Project Allocation |
| `ROLE_PAYROLL_ADMIN` | **Admin Dashboard** (`/dashboard/admin`) | Salary Structure, Monthly Payroll Batch Monitor, EPFO ECR Export, Form 16 Bulk Run, FnF Settlement |
| `ROLE_SUPER_ADMIN` | **Admin Dashboard** (`/dashboard/admin`) | Keycloak Role Sync, Redis Cache Policy & Eviction Console (`cache-management-service`), System Health |

---

## 3. Complete Screen Inventory (Mapped to Backend `FR-01`–`FR-15`)

| Screen ID | Route | Feature Area | Backend Service & FR |
| :--- | :--- | :--- | :--- |
| `SCR-01` | `/login` | Single SSO Login Screen | Keycloak (`FR-02`) |
| `SCR-02` | `/dashboard/user` | Employee Self-Service Dashboard | `employee-master`, `payroll`, `time` (`FR-08, FR-09, FR-11`) |
| `SCR-03` | `/dashboard/admin` | Admin / HR / Ops Command Dashboard | `api-gateway` BFF / Metrics (`FR-01, FR-02`) |
| `SCR-04` | `/recruitment/jds` | Job Requisitions & JD Competency Matrix | `recruitment-service` (`FR-03`) |
| `SCR-05` | `/recruitment/candidates` | Candidate ATS & Pre-Onboarding Trigger | `recruitment-service` (`FR-03`) |
| `SCR-06` | `/risk-audit/queue` | Pre-Onboarding Risk, JD Match & Maker-Checker | `risk-audit-service` (`FR-04, FR-05`) |
| `SCR-07` | `/bgv/cases` | BGV Vendor Tracking & Report Viewer (WORM) | `bgv-service` (`FR-06, NFR-08`) |
| `SCR-08` | `/onboarding/documents` | Offer/Joining/NDA Generator & e-Sign Vault | `onboarding-docs-service` (`FR-07`) |
| `SCR-09` | `/employees/directory` | Employee Master, Employer Entity & Allocation | `employee-master-service` (`FR-08`) |
| `SCR-10` | `/payroll/console` | Payroll Batch Runner, EPFO ECR & Form 16 | `payroll-statutory-service` (`FR-09, FR-10`) |
| `SCR-11` | `/payroll/my-payslips` | Employee Payslips, Tax Regime & Form 16 | `payroll-statutory-service` (`FR-09, FR-10`) |
| `SCR-12` | `/time/timesheets` | Shift Roster, Leave & Client Timesheets | `time-attendance-service` (`FR-11`) |
| `SCR-13` | `/offboarding/fnf` | Resignation, Asset Clearance & FnF Maker-Checker | `employee-master` + `payroll` (`FR-12, FR-05`) |
| `SCR-14` | `/admin/cache` | Redis Cache Policy & Eviction Console | `cache-management-service` (`FR-14`) |
| `SCR-15` | `/admin/audit-logs` | Immutable Compliance & Security Audit Log | `audit-log-service` (`FR-15`) |
