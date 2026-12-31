# Epic `HRMS-E14`: Aadhaar eSign / DocuSign & Multi-State Statutory Automation

**Last Updated:** 2026-12-29  
**Target Quarter:** Q2–Q3 2027 (Jun – Aug 2027)  
**Priority:** P1 (High)  
**Estimated Effort:** 47 Story Points  
**Affected Services:** `onboarding-docs-service`, `payroll-statutory-service`, `notification-pdf-service`, `audit-log-service`, `frontend`

---

## 1. Business Goal

Make onboarding contracts legally binding end-to-end with e-signatures and expand Indian statutory payroll compliance beyond EPFO ECR and Form 16 to cover multi-state Professional Tax (PT), ESI, LWF, TDS/TRACES reconciliation, and tax-regime declarations.

---

## 2. User Stories

### `HRMS-1401` — Pluggable eSign Adapter (Aadhaar eSign / DocuSign / Sandbox) (13 pts)
- **Labels:** `backend`, `onboarding`, `esign`, `security`
- **Acceptance Criteria:**
  - Provider abstraction supporting `SANDBOX` (local SHA-256 mock), `DOCUSIGN`, and `AADHAAR_ESIGN` (via licensed ESP).
  - Signed webhook callback verified with HMAC-SHA256 + timestamp window (5 min) + idempotency key.
  - Store signed PDF + signature certificate/audit trail in MinIO WORM with Object Lock.

### `HRMS-1402` — Employee Tax Regime & Investment Declaration Portal (10 pts)
- **Labels:** `frontend`, `backend`, `payroll`, `india-tax`
- **Acceptance Criteria:**
  - Annual Old vs New tax regime selection with side-by-side projected TDS calculator.
  - Proof submission window (80C, 80D, HRA, LTA, NPS, Home Loan) with file upload to MinIO WORM and Finance Maker-Checker verification workflow.

### `HRMS-1403` — Multi-State Statutory Engine (PT, ESI, LWF) (12 pts)
- **Labels:** `backend`, `payroll`, `statutory`
- **Acceptance Criteria:**
  - Externalized, effective-dated rule tables (via Flyway) for state-wise Professional Tax slabs, ESI wage ceilings/rates, and Labour Welfare Fund cycles.
  - Automated statutory challan summary exports per legal employer entity and work state.

### `HRMS-1404` — Form 16 Part A/B Digital Signing & TRACES Reconciliation (12 pts)
- **Labels:** `backend`, `payroll`, `pdf`, `compliance`
- **Acceptance Criteria:**
  - Bulk import of TRACES Form 16 Part A ZIP/PDFs matched by PAN + Financial Year.
  - Merge with generated Part B, digitally sign using HSM/DSC certificate (Vault-managed key reference), archive in WORM, and trigger `HRMS-E11` employee release notifications.
  - Discrepancy report comparing payroll TDS deducted vs TRACES 24Q deposited.

---

## 3. Security & Compliance
- Raw DSC/signing keys never stored in Git or app config.
- Every eSign envelope creation, webhook receipt, and tax-proof download writes an immutable audit log.

## 4. Refinement Notes for Jira

- **eSign provider:** Treat provider readiness, licensing, sandbox credentials, supported document limits, and jurisdiction as prerequisites. Define provider-neutral envelope states and callback mapping. Sandbox signatures are explicitly non-legal test artifacts and must be impossible to confuse with production signed documents.
- **Callback safety:** Verify signature against the raw request body, enforce timestamp/replay window and idempotency, persist receipt before acknowledging, and define duplicate/out-of-order callback behavior. Store provider request IDs, certificate/verification evidence, and document hash; never store signing secrets in application records.
- **Tax declarations:** Define financial year, submission windows, employee correction rules, file limits/types, and Finance authorization. Treat tax calculator figures as estimates with effective-dated rule inputs and disclosed assumptions; require a reviewed statutory source before production use.
- **Statutory rules:** Add effective-from/to, jurisdiction, employer entity, source/reference, approval/version, and test examples to each rule set. Specify payroll period and rounding. A new rule version must not rewrite closed payroll results; challan export needs reconciliation totals and row-level rejection reasons.
- **Form 16 reconciliation:** Define PAN matching normalization and duplicate/ambiguous match handling without exposing PAN in logs. Validate archive traversal, MIME/type and size of imports, malware scanning, signatures, and totals before release. HSM/DSC key references must resolve only at signing time with least privilege.
- **Verification:** Include invalid/replayed callbacks, provider timeout, cancellation, hash mismatch, wrong financial year, unmatched/duplicate PAN, statutory boundary dates, wrong-state rules, and unauthorized proof/document download cases. Legal/compliance approval is a release dependency, not a substitute for automated tests.
