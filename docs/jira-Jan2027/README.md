# HRMS Portal — 2027 Annual Feature & Improvement Plan (`jira-Jan2027`)

**Last Updated:** 2026-12-29  
**Planning Horizon:** Q1 2027 – Q4 2027 (Jan 2027 – Dec 2027)  
**Baseline:** Continues from existing implemented epics **`HRMS-E1` through `HRMS-E9`** ([`docs/05-jira-epics-and-stories.md`](../05-jira-epics-and-stories.md)) and the Podman + Flyway + Kubernetes + E2E milestone (PR `#85`).

---

## 1. Current Baseline Snapshot (End of 2026)

| Layer | Current Status |
| :--- | :--- |
| **Backend Microservices (12)** | `api-gateway`, `user-iam-service`, `cache-management-service`, `recruitment-service`, `risk-audit-service`, `bgv-service`, `onboarding-docs-service`, `employee-master-service`, `payroll-statutory-service`, `audit-log-service`, `notification-pdf-service`, `time-attendance-service` (Spring Boot 4.2.0 / JDK 25 / Dapr sidecars) |
| **Data & Migrations** | Database-per-service on PostgreSQL 16 with **Flyway** (`V1__create_schema.sql`, `V2__seed_initial_data.sql`) |
| **Frontend SPA** | Angular 19 + Tailwind CSS + Signals across 12 lazy-loaded screens with Keycloak OIDC SSO & RBAC |
| **Local & Cluster Runtime** | Podman Compose (`backend\start-all.bat`), Kind Kubernetes (`k8s\start.bat`), Nginx/Angular `/api` proxy |
| **Quality & Security Gates** | Semgrep CE, Gitleaks, SpotBugs/FindSecBugs, GitGuardian, JaCoCo 70% gate, local SonarQube (`9002`), local Splunk (`8000`) |

---

## 2. 2027 Quarterly Roadmap

```mermaid
flowchart LR
    Q1["Q1 2027 (Jan–Mar)<br/>Hardening, CI/CD, Real-Time<br/>Notifications & OKR Kickoff"] --> Q2["Q2 2027 (Apr–Jun)<br/>Performance Appraisals, LMS/Skills<br/>& Bench Allocation"]
    Q2 --> Q3["Q3 2027 (Jul–Sep)<br/>eSign, Statutory Depth, AI Copilot<br/>& Expense/Contractor Ops"]
    Q3 --> Q4["Q4 2027 (Oct–Dec)<br/>500k Scale, Multi-AZ DR,<br/>Chaos Drills & DPDP Automation"]
```

---

## 3. Epic Portfolio Summary (`HRMS-E10` – `HRMS-E17`)

| Epic ID | Feature Area | Target Quarter | Priority | Est. Story Points | Detailed Doc |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **`HRMS-E10`** | Production Hardening, Security Automation & CI/CD | Q1 2027 | P0 (Critical) | 42 | [HRMS-E10-production-hardening-and-ci-cd.md](./HRMS-E10-production-hardening-and-ci-cd.md) |
| **`HRMS-E11`** | Real-Time Notifications, Outbox & Multi-Channel Email Engine | Q1 2027 | P0 (Critical) | 34 | [HRMS-E11-realtime-notifications-and-email-engine.md](./HRMS-E11-realtime-notifications-and-email-engine.md) |
| **`HRMS-E12`** | Performance Management, OKRs & Appraisal Compensation Cycle | Q1–Q2 2027 | P1 (High) | 55 | [HRMS-E12-performance-appraisal-and-okrs.md](./HRMS-E12-performance-appraisal-and-okrs.md) |
| **`HRMS-E13`** | Learning (LMS), Skills Matrix & Bench/Project Allocation | Q2 2027 | P1 (High) | 50 | [HRMS-E13-learning-skills-and-bench-allocation.md](./HRMS-E13-learning-skills-and-bench-allocation.md) |
| **`HRMS-E14`** | Aadhaar eSign / DocuSign & Multi-State Statutory Automation | Q2–Q3 2027 | P1 (High) | 47 | [HRMS-E14-esign-and-statutory-automation.md](./HRMS-E14-esign-and-statutory-automation.md) |
| **`HRMS-E15`** | Executive HR Analytics & Human-in-the-Loop AI Copilot | Q3 2027 | P2 (Medium) | 55 | [HRMS-E15-ai-copilot-and-hr-analytics.md](./HRMS-E15-ai-copilot-and-hr-analytics.md) |
| **`HRMS-E16`** | Contractor/Vendor Lifecycle & Travel/Expense Reimbursements | Q3–Q4 2027 | P2 (Medium) | 47 | [HRMS-E16-contractor-vendor-and-expense-management.md](./HRMS-E16-contractor-vendor-and-expense-management.md) |
| **`HRMS-E17`** | 500k Scale Benchmarks, Multi-AZ DR, Chaos & DPDP Automation | Q4 2027 | P0 (Critical) | 55 | [HRMS-E17-scale-dr-and-dpdp-compliance.md](./HRMS-E17-scale-dr-and-dpdp-compliance.md) |

**Total Estimated Effort:** **385 Story Points** across 8 epics (about 96 points per quarter, with cross-quarter epic work counted in the epic total).

> **Planning status:** These files are the local planning source for Jira refinement. IDs are proposed keys; the repository does not confirm that Jira issues exist or have been updated. Dates, service versions, and baseline capabilities below are planning assumptions and must be checked against the target environment when each epic is refined.

---

## 4. Key Architecture Principles for 2027 Additions

1. **Database-per-Service + Flyway:** Every new microservice or schema change ships with forward-only `V<n>__*.sql` migrations and rollback notes.
2. **Dapr-First Integration:** Async events use Kafka via Dapr Pub/Sub with Transactional Outbox + `processed_events` idempotency.
3. **Zero Trust & Secret Hygiene:** No hardcoded tokens or disabled TLS in Kubernetes/production manifests; all secrets via Vault / Azure Key Vault CSI Driver.
4. **DPDP / GDPR by Design:** PII fields remain encrypted with Vault AES-256-GCM keys, masked by default, and every unmask/export emits an immutable audit event.
5. **Automated E2E + Quality Gates:** Every epic includes unit tests, Testcontainers integration tests, Playwright UI E2E tests, and SonarCloud/SonarQube Quality Gate checks.

---

## 5. Planning & JIRA Import Guide

### Story fields to put in Jira

Use the story ID as the Jira Summary prefix, then keep the title action-oriented. Populate these fields for every story:

| Jira field | Required content |
| --- | --- |
| Issue type / parent | Story / the matching epic (`HRMS-E10`…`HRMS-E17`) |
| Description | User/operational problem, intended outcome, and in-scope behavior; name the actor and the value delivered. |
| Acceptance criteria | Observable Given/When/Then outcomes, including authorization, validation, failure/retry, and audit behavior where relevant. Avoid implementation-only checks unless they are necessary constraints. |
| Components / labels | Owning service or UI area plus the existing labels in the story. |
| Story points / priority | Keep the estimates and priority here as planning estimates; refine after dependencies and unknowns are resolved. |
| Dependencies / links | Link prerequisite stories and external decisions; do not rely only on prose references. |
| Definition of done | Automated tests at the right boundary, migration/API/event documentation, security checks, observability, and user-facing documentation where applicable. |

### Refinement and delivery rules

- Treat each story as independently reviewable. Split a story if it needs multiple independently releasable outcomes or cannot be completed within a sprint; preserve parent/child links and re-estimate the children.
- Before implementation, resolve provider, legal, tenancy, data-retention, and environment choices called out in the epic. Capture the selected option in Jira; do not silently hard-code a vendor or statutory rule.
- For APIs, record method/path, request and response examples, status codes, authorization scope, and pagination/idempotency behavior. For events, record schema/version, owner, key, delivery semantics, and compatibility rule.
- Every persisted change needs a Flyway migration and upgrade evidence. Prefer forward repair over destructive rollback once production data may exist.
- Every story touching PII, money, signing, or authorization needs negative-path tests and immutable audit evidence. Never use real personal or payroll data in fixtures.
- Mark an epic complete only when its story-level acceptance criteria pass and operational ownership, dashboards/alerts, runbooks, and rollout/rollback plans are available for production-facing changes.

### Proposed dependency sequence

`E10` platform gates and environment overlays → `E11` notification/outbox primitives → `E12`/`E13` business workflows → `E14` signing/statutory integrations and `E15` analytics/AI → `E16` contractor/expense → `E17` scale, DR, and privacy verification. E17 should validate already-delivered flows, not become a prerequisite for their initial implementation. Link exact prerequisite stories during Jira refinement.
