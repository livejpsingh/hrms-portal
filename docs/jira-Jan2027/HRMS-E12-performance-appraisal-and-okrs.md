# Epic `HRMS-E12`: Performance Management, OKRs & Appraisal Compensation Cycle

**Last Updated:** 2026-12-29  
**Target Quarter:** Q1–Q2 2027 (Mar – May 2027)  
**Priority:** P1 (High)  
**Estimated Effort:** 55 Story Points  
**Affected Services:** New `performance-service`, `employee-master-service`, `payroll-statutory-service`, `notification-pdf-service`, `frontend`

---

## 1. Business Goal

Add an end-to-end Performance & Appraisal module supporting annual/half-yearly cycles, OKR cascading, 360° feedback, calibration meetings, and Maker-Checker approved increment/bonus letters that feed directly into `payroll-statutory-service`.

---

## 2. User Stories

### `HRMS-1201` — New `performance-service` Scaffold & Flyway Schema (8 pts)
- **Labels:** `backend`, `microservice`, `flyway`
- **Acceptance Criteria:**
  - Spring Boot 4.2.0 / JDK 25 service with Dapr sidecar, PostgreSQL `hrms_performance_db`, and Flyway migrations (`appraisal_cycles`, `okr_objectives`, `okr_key_results`, `self_reviews`, `manager_reviews`, `calibration_entries`, `compensation_revisions`).
  - API Gateway routes under `/api/v1/performance/**` with RBAC policies.

### `HRMS-1202` — Goal Setting & OKR Cascading (10 pts)
- **Labels:** `backend`, `frontend`, `okr`
- **Acceptance Criteria:**
  - Organization / BU / Manager / Employee OKR hierarchy with weightages totaling `100%`.
  - Quarterly check-in progress updates (`0–100%`), comments, and evidence attachments stored in MinIO WORM.
  - Approval workflow from employee draft → manager locked.

### `HRMS-1203` — Self-Review, Manager Review & Optional 360° Peer Feedback (13 pts)
- **Labels:** `backend`, `frontend`, `workflow`
- **Acceptance Criteria:**
  - Configurable competency rubric and rating scale (1–5).
  - Auto-save drafts, deadline reminders via `HRMS-E11`, and immutable submission timestamps.
  - Anonymized peer feedback aggregation (minimum 3 responses required before displaying averages).

### `HRMS-1204` — HR Calibration & Bell-Curve Normalization Console (8 pts)
- **Labels:** `frontend`, `analytics`, `rbac`
- **Acceptance Criteria:**
  - Accessible only to `ROLE_HR_HEAD`, `ROLE_VP_HEAD`, and `ROLE_HR_OPS`.
  - Compare rating distribution by department/grade/manager with audit-logged override reasons.

### `HRMS-1205` — Compensation Revision, Promotion & Appraisal Letter PDF (16 pts)
- **Labels:** `backend`, `payroll`, `pdf`, `maker-checker`
- **Acceptance Criteria:**
  - Maker-Checker approval for salary hike %, promotion band change, and variable bonus.
  - Emits Kafka event `hrms.compensation.approved` consumed by `payroll-statutory-service` (effective-dated CTC revision) and `employee-master-service` (designation/band update).
  - Generates downloadable Appraisal/Increment Letter PDF archived in MinIO WORM and masked until published.

---

## 3. Security & Compliance
- Employees can only view their own reviews and published compensation letters (`IDOR` tests required).
- Managers can only view direct/skip-level reportees.
- All calibration overrides and compensation approvals emit immutable events to `audit-log-service`.

## 4. Refinement Notes for Jira

- **Cycle configuration:** Define cycle dates, eligible population snapshot, rubric version, rating scale, deadlines, and who may change each setting. Freeze the rubric and eligibility snapshot once reviews open; changes require an audited admin action.
- **OKRs:** Specify parent-child alignment rules, maximum hierarchy depth, objective/key-result ownership, weight validation, progress update history, and attachment access/retention. “Manager locked” must say who can reopen and how that is audited. Reject weights outside 100% with field-level errors.
- **Review privacy:** Define whether peer feedback is anonymous to the employee, manager, and HR, who can see raw responses, and what happens below the minimum threshold. The threshold applies within a defined cycle/competency; do not reveal identities through small-group filters or exports.
- **Compensation approval:** Store proposed and approved values as effective-dated revisions; define currency, rounding, percentage base, effective date, and separation of proposer/approver. Payroll consumption must be idempotent and reconcile rejected/duplicate events. Never mutate historical payslips or prior payroll runs; corrections use a subsequent effective-dated adjustment.
- **Verification:** Test reporting-line authorization, reopened/expired cycles, duplicate submissions, maker-checker self-approval denial, event replay, future-effective revisions, and PDF access before/after publication. Include audit actor, reason, and before/after values without leaking unnecessary salary data.
