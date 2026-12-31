# Epic `HRMS-E17`: 500k Scale Benchmarks, Multi-AZ DR, Chaos & DPDP Automation

**Last Updated:** 2026-12-29  
**Target Quarter:** Q4 2027 (Oct – Dec 2027)  
**Priority:** P0 (Critical)  
**Estimated Effort:** 55 Story Points  
**Affected Services:** All 12+ backend services, `infra/*`, `k8s/*`, `audit-log-service`, `employee-master-service`, `payroll-statutory-service`

---

## 1. Business Goal

Validate enterprise readiness at target IT-Services scale (**500,000+ employees**, **1M+ candidate/alumni records**), prove disaster recovery SLAs (`RPO <= 5m`, `RTO <= 30m`), and automate India DPDP Act 2023 / GDPR privacy lifecycle workflows.

---

## 2. User Stories

### `HRMS-1701` — 500k-Employee Payroll Batch Load & k6 Performance Suite (13 pts)
- **Labels:** `performance`, `payroll`, `kafka`, `k6`
- **Acceptance Criteria:**
  - Synthetic dataset generator creating 500k employees, 32-partition Kafka payroll run, and concurrent portal readers (10k RPS peak).
  - Meet `NFR-02`: full 500k payroll calculation + payslip job enqueue in `< 30 minutes`.
  - Meet `NFR-01`/`NFR-03`: P95 read latency `< 200ms`, Redis cache hit ratio `>= 85%`.
  - Publish baseline report & bottleneck flamegraphs under `docs/benchmarks/`.

### `HRMS-1702` — Multi-AZ High Availability & DR Failover Drills (13 pts)
- **Labels:** `sre`, `dr`, `kubernetes`, `infra`
- **Acceptance Criteria:**
  - Automated failover runbook and quarterly drill simulating primary DB zone loss, Redis primary failover, and Kafka broker loss.
  - Measure and verify **`RPO <= 5 minutes`** and **`RTO <= 30 minutes`**.
  - Validate PostgreSQL PITR backup restoration on clean cluster.

### `HRMS-1703` — Chaos Engineering Tests in Staging (8 pts)
- **Labels:** `sre`, `chaos`, `resilience`
- **Acceptance Criteria:**
  - Inject controlled pod kills, network latency (`+500ms`), and BGV/email webhook outages using Chaos Mesh / Litmus.
  - Confirm Dapr resiliency policies (timeouts, retries, circuit breakers) and DLQs preserve zero data loss and prevent cascading failures.

### `HRMS-1704` — DPDP / GDPR Consent Ledger & DSAR Self-Service Portal (11 pts)
- **Labels:** `compliance`, `dpdp`, `gdpr`, `frontend`, `backend`
- **Acceptance Criteria:**
  - Track explicit candidate/employee consent purposes, timestamps, and withdrawal history.
  - Self-service **Data Subject Access Request (DSAR)** workflow allowing users to download their personal data bundle (JSON/PDF, masked where legally restricted) or request erasure/correction with SLA tracking (e.g. 30-day timer).

### `HRMS-1705` — Automated PII Retention, Legal Hold & Anonymization Jobs (10 pts)
- **Labels:** `compliance`, `dpdp`, `security`, `backend`
- **Acceptance Criteria:**
  - Scheduled retention jobs per data class (e.g., rejected candidates, exited employees, statutory tax records).
  - **Legal Hold flag** overrides deletion for active litigation/audits.
  - Irreversibly anonymize expired PII while keeping aggregate historical metrics and immutable audit references intact.

---

## 3. Exit Criteria
- Signed-off 2027 Production Readiness Review (PRR) covering Scale, DR, Chaos, and DPDP/GDPR audit evidence.
- All SLIs/SLOs wired to Prometheus + Grafana + Alertmanager with paging thresholds.

## 4. Refinement Notes for Jira

- **Load profile:** Define the 500k data shape, distribution, warm/cold cache runs, concurrent users, read/write mix, and infrastructure sizing. “10k RPS peak” needs route mix and duration. Generate synthetic, non-reversible identifiers and publish generator seed/configuration without personal data. Measure enqueue completion separately from PDF completion.
- **Capacity evidence:** Report throughput, P50/P95/P99, error rate, queue lag, CPU/memory, DB pool pressure, Kafka lag, cache hit ratio, and cost/replica count. A result is valid only with repeatable workload and environment details; compare against a recorded baseline and state variance.
- **DR definitions:** Define RPO/RTO start and end events, critical service tiers, replication mode, backup age, and acceptable degraded operation. A drill must record timestamps, data reconciliation, owner, and remediation. Test restore in an isolated clean environment and prove backup credentials are recoverable.
- **Chaos safety:** Run only in an approved isolated staging window with blast-radius limits, stop conditions, monitoring, and rollback. Define “zero data loss” as reconciliation of committed business operations and outbox/DLQ state, not absence of transient errors. Do not inject faults against production without a separately approved exercise plan.
- **Privacy workflow:** Model consent purpose, lawful basis, source, version, timestamp, withdrawal, and notice evidence. DSAR export must verify identity, scope data across service owners, redact third-party/restricted data, and provide an auditable completion report. Correction/erasure requests need case states, deadlines, exceptions, and requester notification.
- **Retention and legal hold:** Define retention schedules with data owner, trigger, duration, legal source, and disposition for each class. Legal hold is scoped, reasoned, approved, reviewed, and removable only by an authorized role. Use crypto-shredding or irreversible anonymization where deletion from immutable backups is not feasible; document backup expiry. Keep audit evidence minimal and avoid retaining identifiers merely for convenience.
- **Verification:** Test DSAR identity failure, partial downstream outage, export expiry, consent withdrawal, overlapping legal hold, expired hold, job retry/idempotency, backup restore reconciliation, and alert delivery. Capture signed drill and privacy evidence in a restricted location with access/retention controls.
