# Epic `HRMS-E13`: Learning (LMS), Skills Matrix & Bench/Project Allocation

**Last Updated:** 2026-12-29  
**Target Quarter:** Q2 2027 (Apr – Jun 2027)  
**Priority:** P1 (High)  
**Estimated Effort:** 50 Story Points  
**Affected Services:** New `talent-skills-service` (or module inside `employee-master-service`), `recruitment-service`, `frontend`

---

## 1. Business Goal

Purpose-built for **IT Service-based enterprises** managing large billable & bench workforces: track employee technical skills, cloud/security certifications, mandatory compliance trainings, bench aging, and internal job rotation before hiring externally.

---

## 2. User Stories

### `HRMS-1301` — Employee Skills Matrix & Proficiency Taxonomy (8 pts)
- **Labels:** `backend`, `frontend`, `skills`
- **Acceptance Criteria:**
  - Standardized skill catalog (Languages, Frameworks, Cloud, Data/AI, Domain) with proficiency levels (`Beginner`, `Intermediate`, `Advanced`, `Expert`) and years of experience.
  - Employee self-declaration + manager endorsement flag.

### `HRMS-1302` — Certifications & Mandatory Compliance Training Tracker (10 pts)
- **Labels:** `backend`, `frontend`, `compliance`
- **Acceptance Criteria:**
  - Track external certifications (AWS, Azure, GCP, Kubernetes, PMP, etc.) with credential URL, expiry date, and WORM certificate proof.
  - Auto-notify employees and managers 60/30/7 days prior to expiry or mandatory InfoSec/POSH/DPDP training deadlines via `HRMS-E11`.

### `HRMS-1303` — Bench Aging & Billability Dashboard (10 pts)
- **Labels:** `frontend`, `analytics`, `it-services`
- **Acceptance Criteria:**
  - Live view of Allocated vs Bench vs Shadow vs Notice-Period headcount, broken down by skill cluster, grade, location, and bench aging buckets (`0–15d`, `16–30d`, `31–60d`, `60+d`).
  - Exportable CSV report (audit-logged).

### `HRMS-1304` — Internal Job Posting (IJP) & Bench-to-Requisition Matching (12 pts)
- **Labels:** `backend`, `frontend`, `recruitment`
- **Acceptance Criteria:**
  - When a requisition is created in `recruitment-service`, automatically surface top-matching internal bench employees (skill overlap %, grade fit, location/remote preference, client BGV/NDA readiness).
  - Support one-click internal nomination and client interview scheduling before external sourcing.

### `HRMS-1305` — Client-Specific BGV / NDA Readiness Gates (10 pts)
- **Labels:** `bgv`, `compliance`, `security`
- **Acceptance Criteria:**
  - Configurable compliance gates per client project (e.g., global criminal check, drug test, specific NDA template, ISO/SOC2 training completion).
  - Block project allocation if mandatory client gates are incomplete (with VP Head exception workflow + audit trail).

---

## 3. Exit Criteria
- Measurable reduction in external hiring for roles fillable from internal bench.
- Automated compliance training reminders running end-to-end against `notification-pdf-service`.

## 4. Refinement Notes for Jira

- **Service boundary:** Decide during `HRMS-1301` whether skills/certifications belong in a new `talent-skills-service` or `employee-master-service`. Record the owner, database, API routes, and event contracts before adding gateway routes; do not split ownership of the same skill record.
- **Taxonomy and evidence:** Define catalog stewardship, taxonomy versioning, proficiency evidence, endorsement timestamp/actor, and who may change verified skills. Credential URLs are untrusted input; validate schemes and avoid exposing private vendor links. Certificate objects need file validation, malware scanning, access controls, retention, and audited download.
- **Bench and matching:** Define one authoritative source and status transition for allocation state, effective dates, timezone/location handling, and aging bucket boundaries (use non-overlapping ranges; current `60+d` overlaps `31–60d`). Publish match factors and weights, explain results to recruiters, and allow manual ranking override with reason. Do not use protected traits or infer them.
- **Client gates:** Model requirements by client/project with version/effective date and evidence status. Block allocation with a reason code when a required gate is missing, expired, or pending. Define emergency exception approver, expiry, and audit; exception cannot silently mark evidence complete.
- **Verification:** Cover expired credentials, duplicate certificates, manager endorsement authorization, stale requisition data, tie/zero-match ranking, changed client requirements, and exception expiry. Measure internal nomination-to-placement and external requisitions avoided with a documented denominator.
