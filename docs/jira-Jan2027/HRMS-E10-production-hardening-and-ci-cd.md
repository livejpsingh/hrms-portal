# Epic `HRMS-E10`: Production Hardening, Security Automation & CI/CD

**Last Updated:** 2026-12-29  
**Target Quarter:** Q1 2027 (Jan – Feb 2027)  
**Priority:** P0 (Critical)  
**Estimated Effort:** 42 Story Points  
**Affected Services / Areas:** `.github/workflows/*`, `k8s/*`, `infra/*`, `backend/api-gateway`, `frontend/*`

---

## 1. Business Goal

Eliminate remaining security/dev-default debt, activate automated quality gates on GitHub (SonarCloud, CodeQL, OWASP Dependency-Check, Playwright E2E), and prepare the deferred major dependency upgrade track (`Angular 19 → 20+`, `OpenPDF 2.x → 4.x`) safely behind automated regression tests.

---

## 2. User Stories

### `HRMS-1001` — Enable SonarCloud & CodeQL Gates on GitHub `main` (5 pts)
- **Labels:** `ci-cd`, `security`, `sonarqube`
- **Acceptance Criteria:**
  - Configure `HRMS_SONAR_ENABLED=true`, `SONAR_HOST_URL=https://sonarcloud.io`, and `SONAR_TOKEN` secret on GitHub.
  - Enable `HRMS_CODEQL_ENABLED=true` for Java/Kotlin and JavaScript/TypeScript.
  - Enable `fetch-depth: 0` and `-Dsonar.scm.disabled=false` in the `sonar` workflow job for accurate New Code tracking.
  - Configure branch protection on `main` requiring CI, security scans, and Quality Gate pass.

### `HRMS-1002` — Zero-Secret K8s & Production TLS Hardening (8 pts)
- **Labels:** `security`, `kubernetes`, `vault`
- **Acceptance Criteria:**
  - Replace static `k8s/02-secret.yaml` values with **External Secrets Operator / Azure Key Vault CSI Driver** templates for staging & production.
  - Enable TLS & SASL/mTLS for Kafka (`authType`, `disableTls: "false"`) and remove `skipVerify: "true"` in `k8s/03-dapr-components.yaml` for non-local overlays.
  - Add Kustomize overlays: `k8s/overlays/local`, `k8s/overlays/staging`, `k8s/overlays/prod`.
  - Verify `kubeconform` / `trivy config` passes with zero HIGH/CRITICAL findings in CI.

### `HRMS-1003` — Automated Playwright E2E Suite in CI (13 pts)
- **Labels:** `qa`, `e2e`, `playwright`, `frontend`
- **Acceptance Criteria:**
  - Replace manual Chrome DevTools checks with headless Playwright specs covering all 12 screens (`login` → Keycloak SSO → `admin/user dashboards`, `recruitment`, `risk-audit`, `bgv`, `onboarding`, `employees`, `payroll`, `time`, `offboarding`, `cache`, `audit-logs`, and `notifications` popover).
  - Assert zero console errors, zero unexpected 4xx/5xx responses, and clean accessibility labels (`aria-label`, `<label for>`).
  - Upload HTML trace/video artifacts on failure in GitHub Actions.

### `HRMS-1004` — Accessibility & Form Hygiene Audit Fixes (5 pts)
- **Labels:** `frontend`, `accessibility`, `wcag`
- **Acceptance Criteria:**
  - Fix missing `<label for>` associations and `id`/`name` attributes surfaced during the Dec 2026 Chrome DevTools E2E run.
  - Pass `axe-core` WCAG 2.1 AA checks across Login, Command Center, Recruitment, Employee Directory, Payroll, and Timesheets.

### `HRMS-1005` — Safe Dependency Upgrade Track (Angular LTS & OpenPDF) (8 pts)
- **Labels:** `tech-debt`, `frontend`, `backend`
- **Acceptance Criteria:**
  - Upgrade Angular step-by-step (19 → 20 → 21) with `ng update` and full Playwright regression run per hop.
  - Evaluate and migrate `com.github.librepdf:openpdf` from `2.0.3` to `4.x` (or lock with documented waiver if API breaking), verifying Offer/Appointment/Form 16 PDF output byte structure.
  - Commit `frontend/package-lock.json` and switch CI `sonar` job from `npm install` to `npm ci`.

### `HRMS-1006` — API Gateway Negative-Path & AuthZ Contract Tests (3 pts)
- **Labels:** `security`, `api-gateway`, `testing`
- **Acceptance Criteria:**
  - Automated WebTestClient tests confirming unauthenticated requests return `401`, unauthorized role requests return `403`, `/dapr/subscribe` & `/dapr/config` allow `GET` only, and bare collection routes (`/api/v1/notifications`, `/api/v1/employees`) do not receive trailing slashes.

## 3. Refinement Notes for Jira

- **Order / dependencies:** `HRMS-1006` can start with the current gateway; `HRMS-1001` and `HRMS-1002` establish the CI and environment controls used by `HRMS-1003` and `HRMS-1005`. Link those prerequisites in Jira and keep the suite useful on pull requests before making branch protection mandatory.
- **Sonar/CodeQL secrets:** `SONAR_TOKEN` is an Actions secret, never a repository variable or workflow literal. Workflows must fail clearly when a required gate is enabled but credentials/configuration are missing; local builds should not require cloud credentials.
- **Environment overlays:** Local may use disposable development credentials and relaxed transport only when isolated. Staging/prod must fail closed if secret-provider or TLS configuration is absent. Rendered manifests must not contain secret values; validate references as well as source YAML. Select one secret provider per deployment target rather than requiring both.
- **E2E scope:** Define a smoke journey and a separately scheduled/full suite. Test role-specific paths with deterministic fixtures and a non-production identity provider; classify expected `401/403/404` responses so the assertion is zero *unexpected* errors. Do not make third-party live availability a CI dependency. Upload traces only on failure and apply artifact retention limits.
- **Accessibility:** Record axe violations by route and severity; the story passes with zero serious/critical violations on the named routes. Keyboard focus, accessible names, and error announcements need manual checks where automated scanning cannot establish usability.
- **Upgrade sequencing:** Keep Angular and OpenPDF as independently mergeable upgrade steps. `HRMS-1005` should permit a documented, owner-approved waiver with an expiry/revisit date; do not combine the waiver with an unverified release. PDF regression evidence must compare semantic content, page count, fonts, metadata, and download behavior, not require byte-for-byte equality when timestamps/IDs vary.
- **Definition of done:** Workflow tests cover enabled and disabled gates, fork/untrusted PR behavior, and missing secrets. `kubeconform`/Trivy versions and policy exceptions are pinned/reviewed. Branch protection is verified against the actual GitHub repository settings and required check names.

## 4. Exit Criteria
- All `main` PRs blocked on passing CI, Semgrep, Gitleaks, SpotBugs/FindSecBugs, SonarCloud Quality Gate, and Playwright E2E smoke suite.
- Zero plaintext secrets in `k8s/overlays/staging` and `k8s/overlays/prod`.
