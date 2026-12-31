# Epic `HRMS-E15`: Executive HR Analytics & Human-in-the-Loop AI Copilot

**Last Updated:** 2026-12-29  
**Target Quarter:** Q3 2027 (Jul – Sep 2027)  
**Priority:** P2 (Medium)  
**Estimated Effort:** 55 Story Points  
**Affected Services:** New `analytics-ai-service`, `recruitment-service`, `employee-master-service`, `payroll-statutory-service`, `frontend`

---

## 1. Business Goal

Deliver executive-ready workforce analytics (attrition, headcount, hiring velocity, payroll variance, bench cost) and pragmatic AI assistants with strict **human-in-the-loop**, **PII-redaction**, and **auditability** guardrails.

---

## 2. User Stories

### `HRMS-1501` — Materialized Workforce Analytics Read Models (13 pts)
- **Labels:** `backend`, `kafka`, `cqrs`, `analytics`
- **Acceptance Criteria:**
  - Kafka consumer projecting non-PII aggregate metrics (headcount, attrition, hiring funnel conversion, BGV SLA turnaround, payroll run totals, bench %) into `hrms_analytics_db`.
  - Zero cross-service DB joins; dashboards query pre-aggregated views in `< 200ms` P95.

### `HRMS-1502` — Executive Analytics Dashboard (`ROLE_HR_HEAD`, `ROLE_VP_HEAD`, `ROLE_FINANCE`) (10 pts)
- **Labels:** `frontend`, `analytics`, `charts`
- **Acceptance Criteria:**
  - Interactive trend charts for Headcount vs Attrition, Time-to-Hire, Bench Cost, Overtime/Leave Utilization, and Month-over-Month Payroll Variance.
  - Drill-down filters by Business Unit, Location, Grade, and Date Range.

### `HRMS-1503` — AI JD Generator & Resume Screening Assistant (Human-in-the-Loop) (12 pts)
- **Labels:** `ai`, `recruitment`, `responsible-ai`
- **Acceptance Criteria:**
  - Strip direct PII (name, gender, age, photo, address) before sending resume text to the LLM gateway.
  - Output structured skill-match score + missing skills + interview focus questions.
  - **Mandatory human decision:** AI never auto-rejects candidates; recruiter overrides are logged for bias auditing.

### `HRMS-1504` — RAG HR Policy Copilot (Grounded in WORM Policy Vault) (12 pts)
- **Labels:** `ai`, `rag`, `self-service`
- **Acceptance Criteria:**
  - Index approved HR policy PDFs (Leave, Travel, POSH, Remote Work, Notice Period, Medical Insurance) in vector store.
  - Answer employee questions with inline citations to exact policy document version and section; refuse answers when no grounded citation exists.
  - Strictly block access to other employees' records or payroll data.

### `HRMS-1505` — AI Guardrails, Token Quotas & Prompt/Response Audit (8 pts)
- **Labels:** `security`, `ai`, `dpdp`, `compliance`
- **Acceptance Criteria:**
  - Enforce per-role rate limits, monthly token budgets, PII scrubbing filter, and prompt-injection checks.
  - Log metadata (user, model, latency, token count, citation IDs) without storing raw sensitive PII.

---

## 3. Exit Criteria
- Zero PII sent to external LLM endpoints (verified via automated redaction test suite).
- All analytics endpoints enforce strict RBAC and exclude individual salary details for non-authorized roles.

## 4. Refinement Notes for Jira

- **Analytics contract:** Name source events, metric definitions, time window, dimensions, late-event correction policy, and freshness target for every KPI. “Attrition”, “bench cost”, and “payroll variance” need owner-approved formulas and denominators before implementation. Document data lineage and dashboard “as of” time.
- **Performance target:** `P95 < 200ms` needs a stated route/query, dataset size, concurrency, cache state, and measurement window. Apply tenant/role filters before aggregation or drill-down; do not rely on UI filters for authorization.
- **AI boundary:** Confirm approved model/provider, hosting/region, retention/training terms, data processing basis, and budget before sending any content. Redaction must be tested after extraction and immediately before egress; fail closed if redaction or provider policy checks fail. Keep candidate and employee data out of provider logs.
- **Decision support:** AI output is advisory and must show source/uncertainty, model/version, and human reviewer action. Do not generate or infer protected-class traits. Screening scores cannot be the sole basis for employment decisions; retain override reasons and monitor outcome disparities with an approved, privacy-preserving method.
- **RAG controls:** Version and access-control policy documents at ingestion and retrieval. Citations must resolve to the exact approved version and section. Re-check authorization on retrieved chunks, defend against instructions embedded in documents, and return “not found in approved sources” when evidence is insufficient. Never index employee case/payroll records in the policy corpus.
- **Verification:** Test prompt injection, redaction bypass, role/tenant cross-access, stale/revoked documents, empty citations, quota exhaustion, provider outage, and deletion/retention behavior. Metrics must not contain raw prompts or responses with PII.
