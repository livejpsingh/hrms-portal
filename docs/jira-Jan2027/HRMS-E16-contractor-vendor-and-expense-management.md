# Epic `HRMS-E16`: Contractor/Vendor Lifecycle & Travel/Expense Reimbursements

**Last Updated:** 2026-12-29  
**Target Quarter:** Q3–Q4 2027 (Aug – Nov 2027)  
**Priority:** P2 (Medium)  
**Estimated Effort:** 47 Story Points  
**Affected Services:** New `expense-vendor-service`, `employee-master-service`, `payroll-statutory-service`, `time-attendance-service`, `frontend`

---

## 1. Business Goal

Support the non-FTE workforce (contractors, vendors, C2H conversions) common in IT Service enterprises, and add an automated Travel & Expense reimbursement workflow with receipt scanning and Maker-Checker approval flowing directly into payroll.

---

## 2. User Stories

### `HRMS-1601` — Vendor Master, SOW/PO & Contractor Onboarding (13 pts)
- **Labels:** `backend`, `frontend`, `contractor`, `vendor`
- **Acceptance Criteria:**
  - Maintain staffing vendor master (GSTIN, PAN, MSA expiry, payment terms).
  - Track contractor SOW/PO budget, billing rate, end date, and auto-alerts 30/15 days before contract expiry.
  - Support Contractor-to-FTE (C2H) conversion workflow reusing BGV/WORM history.

### `HRMS-1602` — Contractor Timesheet-to-Invoice Reconciliation (10 pts)
- **Labels:** `backend`, `finance`, `time-attendance`
- **Acceptance Criteria:**
  - Reuse approved hours from `time-attendance-service` to generate vendor invoice reconciliation sheets.
  - Flag hours exceeding PO cap or missing manager approval.

### `HRMS-1603` — Employee Travel & Expense Claim Submission (12 pts)
- **Labels:** `frontend`, `backend`, `expenses`
- **Acceptance Criteria:**
  - Multi-category claims (Domestic/International Travel, Lodging, Meals, Client Entertainment, WFH Equipment, Certification Fees).
  - Upload receipts (PDF/JPEG/PNG `<= 5 MB`) to MinIO WORM with duplicate receipt hash detection (SHA-256).
  - Policy-limit validator highlighting over-cap items before submission.

### `HRMS-1604` — Maker-Checker Approval & Payroll Reimbursement Sync (12 pts)
- **Labels:** `backend`, `payroll`, `maker-checker`
- **Acceptance Criteria:**
  - Manager approves business need → Finance verifies receipt & tax applicability (Maker-Checker; self-approval blocked).
  - Approved claims emit Kafka event `hrms.expense.approved` consumed by `payroll-statutory-service` for payout in the next cycle (taxable vs non-taxable component split).

---

## 3. Security & Compliance
- Enforce SHA-256 duplicate detection and file-type/size validation on all receipt uploads.
- Strict SoD (Segregation of Duties): claimant ≠ manager approver ≠ finance payout approver.

## 4. Refinement Notes for Jira

- **Identity and lifecycle:** Define contractor identity linkage, employer/vendor relationship, C2H conversion ownership, and what BGV/NDA evidence may be reused. Reuse by reference with authorization and provenance; do not copy raw evidence into another service. Specify expiry/revocation behavior for linked checks.
- **Vendor and PO controls:** Define legal entity/currency, tax identifier encryption/masking, PO budget and rate units, amendments, effective dates, and who can approve vendor master changes. Prevent allocation or invoice approval beyond remaining PO cap unless an authorized amendment is recorded.
- **Expense policy:** Version policies by employer, location, role, and effective date. Clarify per-diem, FX source/date, tax treatment, required receipt thresholds, and out-of-policy override authority. Show the employee estimated reimbursement and reason before submission; policy rules must be server-authoritative.
- **Receipt handling:** Validate actual file content (not extension alone), size and malware status; hash normalized file bytes; define duplicate scope and a safe message that does not reveal another claimant's identity. Keep storage references private and issue short-lived authorized downloads.
- **Payroll sync:** Define approved claim components, tax classification owner, cutoff behavior, idempotency key, currency rounding, and reconciliation/failed-event handling. A rejected payroll event remains visible to Finance and is safely replayable; do not create duplicate payout rows.
- **Verification:** Test self-approval and role separation, stale policy version, FX boundary, over-cap claim, duplicate receipt, malicious upload, rejected payroll sync, late approval after cutoff, and C2H evidence authorization.
