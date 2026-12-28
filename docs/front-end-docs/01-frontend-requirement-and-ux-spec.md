# 01 — Frontend Requirement Understanding & UX Specification

**Last Updated:** 2026-12-29

> **Backend References**: [00-requirement-understanding-and-gaps.md](../00-requirement-understanding-and-gaps.md) (`FR-01`–`FR-15`), [03-sequence-diagrams.md](../03-sequence-diagrams.md) (Diagram 1).

---

## 1. Single-Screen Login & Keycloak SSO Entry Flow

The Angular application intentionally exposes **only ONE public entry screen**: the **Login Screen** (`/login`), displaying clean branding **`HRMS Portal — Complete HR Solution`** (with zero internal IDs, technical tags, or company entity noise on the login screen). There are no local username/password forms in Angular; login supports all **IT & product-based software company roles** (`Employee`, `HR`, `Admin`, `Finance`, Engineering/Product Managers, Risk Auditors, and Leadership).

```mermaid
flowchart LR
    A["User visits / or /login"] --> B["Clean Login Screen<br/>('HRMS Portal — Complete HR Solution' + SSO Role Login)"]
    B -->|Click Login| C["Redirect to Keycloak<br/>(OAuth 2.0 + PKCE)"]
    C --> D{"Auth Method"}
    D -->|Corporate AD / Okta| E["SAML 2.0 Federation"]
    D -->|Direct Keycloak| F["Keycloak Credentials + MFA"]
    E & F --> G["Callback /auth/callback<br/>(Exchange Code for JWT)"]
    G --> H["Load User Profile + RBAC Roles<br/>(/api/v1/iam/me)"]
    H --> I{"Role-Based Landing"}
    I -->|HR Head / VP Head / Admin / HR Ops / Recruiter / Auditor / Finance| J["Role Landing Screen<br/>(/dashboard/admin, /onboarding/documents, etc.)"]
    I -->|Employee / Engg Manager / Product Manager| K["Employee & Team Dashboard<br/>(/dashboard/user)"]
```

### Key UX Rules:
1. **Unauthenticated Access**: Any route other than `/login` and `/auth/callback` is blocked by `AuthGuard` and redirects to `/login`.
2. **Post-Login RBAC Hydration**: Immediately after Keycloak returns the OIDC token, Angular calls `GET /api/v1/iam/me` (via API Gateway -> `user-iam-service`) to fetch the user's profile (`department`, `avatarUrl`, `employerEntityId`, `roles`, and preferences).
3. **Top-Right Header Profile Dropdown (No Bottom-Left User Info)**:
   - Logged-in user details are absent from the bottom-left sidebar and standalone `Sign Out` header button is removed.
   - Top-right `#profile-menu-trigger` opens `#profile-dropdown-menu` containing in exact order:
     1. User Details (avatar, full name, role, employee ID, email, department/entity)
     2. **Manage Account** (modal to view/update display name, phone, preferred tax regime, email notification opt-in)
     3. **Change Photo** (upload `PNG`/`JPEG`/`WEBP` `<= 2 MB` or select preset for the individual logged-in user)
     4. **Sign Out** (must be the **last** item in the dropdown)
4. **Privileged Header Role Switcher**:
   - `#header-role-container` (`#header-role-select`) is rendered **only** when the authenticated user holds `ROLE_SUPER_ADMIN` (Portal Admin), `ROLE_HR_HEAD` (HR Head), or `ROLE_VP_HEAD` (VP Head).
   - Completely omitted from the DOM for all standard roles (`ROLE_EMPLOYEE`, `ROLE_MANAGER`, `ROLE_PRODUCT_MANAGER`, `ROLE_HR_OPS`, `ROLE_HR_RECRUITER`, `ROLE_FINANCE`, `ROLE_RISK_AUDITOR`).
   - Switching view role dynamically updates left-sidebar screen visibility and redirects to the selected role's default landing route if the current screen is unauthorized.
5. **Default Icon-Only Left Sidebar & Top Screen Heading**:
   - `<aside>` defaults to collapsed icon-only navigation (`w-16`, `sidebarExpanded = false`) with unclipped fixed floating hover tooltips (`role="tooltip"`).
   - Central `<main>` renders the selected screen's exact title as the single top heading (`<h1 id="screen-heading">`).
6. **Header Notification Bar & Email Trigger**:
   - `<header>` includes `#header-notification-bar` showing unread count (`#notif-unread-badge`), latest user-change summary (`#header-latest-notif`), email dispatch status (`#email-dispatch-status`, e.g., `DISPATCHED`), and `#notif-popover` with `Mark all read`.
   - Backed in production by Transactional Outbox -> Kafka `hrms.notifications.events` -> `notification-pdf-service` -> SMTP/SES + SSE/WebSocket `/api/v1/notifications/stream`.

---

## 2. Role-Based Dashboards & Feature-to-Screen Mapping (IT & Product Software Company)

| Role (`Keycloak`) | Display Label | Default Landing Screen | Accessible Screens & Features | Privileged Role Switcher? |
| :--- | :--- | :--- | :--- | :--- |
| `ROLE_EMPLOYEE` | Software Engineer (Employee) | `SCR-02` (`/dashboard/user`) | Employee & Team Dashboard (`SCR-02`), Offer/Appointment/NDA Vault (`SCR-08`), My Payslips & Form 16 (`SCR-11`), Shifts/Leave/Timesheets (`SCR-12`), Offboarding (`SCR-13`) | No |
| `ROLE_MANAGER` | Engineering Manager | `SCR-02` (`/dashboard/user`) | `SCR-02`, Job Requisitions (`SCR-04`), Employee Master & Allocation (`SCR-09`), My Payslips (`SCR-11`), Timesheet & Leave Approvals (`SCR-12`) | No |
| `ROLE_PRODUCT_MANAGER` | Product Manager | `SCR-02` (`/dashboard/user`) | `SCR-02`, Job Requisitions & JD Matrix (`SCR-04`), Squad Allocation (`SCR-09`), My Payslips (`SCR-11`), Timesheets (`SCR-12`) | No |
| `ROLE_HR_OPS` | HR Operations | `SCR-08` (`/onboarding/documents`) | `SCR-02`, `SCR-03`, Risk Queue (`SCR-06`), BGV Cases (`SCR-07`), Offer & Appointment Letter PDF Generation & e-Sign Vault (`SCR-08`), Employee Master (`SCR-09`), `SCR-11`, `SCR-12`, Offboarding (`SCR-13`) | No |
| `ROLE_HR_RECRUITER` | HR Recruiter | `SCR-04` (`/recruitment/jds`) | `SCR-02`, `SCR-03`, Job Requisitions (`SCR-04`), Candidate ATS & Pre-Onboarding (`SCR-05`), BGV Cases (`SCR-07`), `SCR-11` | No |
| `ROLE_HR_HEAD` | HR Head | `SCR-03` (`/dashboard/admin`) | All HR, Talent, Risk, BGV, Onboarding, Employee Master, Payroll, Timesheet, Offboarding & Audit screens (`SCR-02..SCR-13`, `SCR-15`) | **Yes** |
| `ROLE_FINANCE` | Finance & Payroll | `SCR-10` (`/payroll/console`) | `SCR-02`, `SCR-03`, Payroll Batch, EPFO ECR & Form 16 (`SCR-10`), `SCR-11`, Offboarding FnF Maker-Checker (`SCR-13`), Audit Logs (`SCR-15`) *(supersedes `ROLE_PAYROLL_ADMIN`)* | No |
| `ROLE_RISK_AUDITOR` | Risk & Compliance Auditor | `SCR-06` (`/risk-audit/queue`) | `SCR-02`, `SCR-03`, Pre-Onboarding Risk & 4-Eyes (`SCR-06`), BGV WORM Reports (`SCR-07`), `SCR-11`, Immutable Audit Logs (`SCR-15`) | No |
| `ROLE_VP_HEAD` | VP Head | `SCR-03` (`/dashboard/admin`) | `SCR-02`, `SCR-03`, `SCR-04`, `SCR-08`, `SCR-09`, `SCR-11`, `SCR-12`, `SCR-15` | **Yes** |
| `ROLE_SUPER_ADMIN` | Portal Admin | `SCR-03` (`/dashboard/admin`) | Full access across all screens (`SCR-02..SCR-15`) including Redis Cache Policy (`SCR-14`) & Audit Logs (`SCR-15`) | **Yes** |

---

## 3. Complete Screen Inventory (Mapped to Backend `FR-01`–`FR-15`)

| Screen ID | Route | Feature Area | Backend Service & FR |
| :--- | :--- | :--- | :--- |
| `SCR-01` | `/login` | Clean Login Screen (`HRMS Portal — Complete HR Solution`) | Keycloak (`FR-02`) |
| `SCR-02` | `/dashboard/user` | Employee & Team Dashboard | `employee-master`, `payroll`, `time` (`FR-08, FR-09, FR-11`) |
| `SCR-03` | `/dashboard/admin` | Operations Command Center | `api-gateway` BFF / Metrics (`FR-01, FR-02`) |
| `SCR-04` | `/recruitment/jds` | Job Requisitions & JD Matrix | `recruitment-service` (`FR-03`) |
| `SCR-05` | `/recruitment/candidates` | Candidate ATS & Pre-Onboarding | `recruitment-service` (`FR-03`) |
| `SCR-06` | `/risk-audit/queue` | Pre-Onboarding Risk & 4-Eyes | `risk-audit-service` (`FR-04, FR-05`) |
| `SCR-07` | `/bgv/cases` | BGV Tracking & WORM Reports (with PDF Download) | `bgv-service` (`FR-06, NFR-08`) |
| `SCR-08` | `/onboarding/documents` | Offer, Appointment & e-Sign Vault (PDF Generation & Download) | `onboarding-docs-service` (`FR-07`) |
| `SCR-09` | `/employees/directory` | Employee Master, Employer Entity & Allocation | `employee-master-service` (`FR-08`) |
| `SCR-10` | `/payroll/console` | Payroll Batch Runner, EPFO ECR & Form 16 | `payroll-statutory-service` (`FR-09, FR-10`) |
| `SCR-11` | `/payroll/my-payslips` | Employee Payslips, Tax Regime & Form 16 | `payroll-statutory-service` (`FR-09, FR-10`) |
| `SCR-12` | `/time/timesheets` | Shift Roster, Leave & Client Timesheets | `time-attendance-service` (`FR-11`) |
| `SCR-13` | `/offboarding/fnf` | Resignation, Asset Clearance & FnF Maker-Checker | `employee-master` + `payroll` (`FR-12, FR-05`) |
| `SCR-14` | `/admin/cache` | Redis Cache Policy & Eviction Console | `cache-management-service` (`FR-14`) |
| `SCR-15` | `/admin/audit-logs` | Immutable Compliance & Security Audit Log | `audit-log-service` (`FR-15`) |
