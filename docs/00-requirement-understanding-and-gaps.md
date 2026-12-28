# 00 — Requirement Understanding & Production-Grade Gap Analysis

**Last Updated:** 2026-12-29

## 1. Domain Context: IT Service-Based & IT/Product-Based Software Enterprise HRMS
Unlike a single-purpose HR tool, a modern IT Service-based and IT/Product-based software enterprise (spanning both client-services delivery and core product engineering organizations) operates with unique scale and operational complexity:
- **Workforce & Role Mix**: Full-time software engineers (`ROLE_EMPLOYEE`), engineering managers (`ROLE_MANAGER`), product managers (`ROLE_PRODUCT_MANAGER`), HR operations & recruiters (`ROLE_HR_OPS`, `ROLE_HR_RECRUITER`), HR leadership (`ROLE_HR_HEAD`), finance & payroll specialists (`ROLE_FINANCE`), risk & compliance auditors (`ROLE_RISK_AUDITOR`), VP engineering/product leaders (`ROLE_VP_HEAD`), and portal administrators (`ROLE_SUPER_ADMIN`), alongside contractors, interns, and alumni.
- **High-Volume Hiring & Onboarding**: Campus and lateral hires across product suites and client delivery units, driving spikes in JD competency matching, BGV checks, and digital Offer Letter / Appointment Letter generation.
- **Project, Product & Bench Lifecycle**: Employees move between **Core Product Suites**, **Bench**, **Client Projects** (billable/non-billable), and **Onsite/Offshore** locations, requiring client-specific BGV and NDA/compliance clearances.
- **Strict Statutory & Legal Governance (India + Global)**: EPFO (UAN/ECR), PAN/TAN validation, TDS, Form 16 (Part A & B), Professional Tax, Gratuity, Labour Welfare Fund, and immutable legal document retention (WORM).

---

## 2. Core Functional Requirements (From User Brief)

| # | Area | Core Requirements |
| :--- | :--- | :--- |
| 1 | **Frontend & Gateway** | Angular UI; Spring Boot API Gateway (`Spring Boot 4.0.2`, `JDK 25`) communicating with backend microservices via **Dapr**. |
| 2 | **Microservices & Data** | Independent feature-aligned microservices, each owning its **own dedicated database** (Database-per-Service). |
| 3 | **User Management & SSO** | Separate User Management / IAM module powered by **Keycloak** supporting **RBAC** and dual SSO protocols: **SAML 2.0** and **OAuth 2.0 / OIDC**. |
| 4 | **Hiring & Onboarding** | End-to-end recruitment pipeline, offer acceptance, digital onboarding, employee-employer relationship setup. |
| 5 | **Pre-Onboarding Risk, Audit & JD Check** | Automated and manual **Risk & Audit verification** *before* onboarding completion, validating candidate profile/credentials against the **Job Description (JD)** requirements. |
| 6 | **BGV Integration** | Integration with third-party Background Verification (BGV) agencies; real-time/webhook updates per BGV report (identity, education, employment, criminal, UAN history). |
| 7 | **Contracts & Legal Documents** | Generation, e-signing, and archival of Offer Letter, Joining Letter, Appointment Letter, NDA, Employment Contract, IP Assignment, Relieving/Experience Letters. |
| 8 | **Payroll & Statutory Compliance** | Salary computation, payslips, **EPFO**, **TAN** (employer), **PAN** (employee), **Form 16**, tax declarations, reimbursements, Full & Final (FnF) settlement. |
| 9 | **Centralized Caching** | Dedicated **Redis Cache Management Service** (key/value governance, invalidation, monitoring) + **reusable Spring Boot JAR dependency** embedded in every microservice for cache optimization. |
| 10 | **Event-Driven Scale** | High-throughput messaging (**Kafka vs RabbitMQ** evaluation) to prevent throughput degradation under millions of concurrent/burst requests. |

---

## 3. Production-Grade Additions (Gaps Identified & Added)

To make this truly **production-grade** for an IT Services enterprise, the following critical capabilities are added to the architecture and MVP/Roadmap:

### A. Functional Additions
1. **Timesheets, Leave & Shift Management (IT Services Critical)**:
   - Attendance, leave balances, shift/on-call allowances, and project timesheets feed directly into **Payroll** (loss of pay, overtime, shift allowance) and **Client Billing**.
2. **Project Allocation & Bench Management**:
   - Tracks employee allocation (`Bench`, `Shadow`, `Billable`, `Internal`), reporting manager hierarchy, and client-mandated compliance checks before project deployment.
3. **Maker-Checker (Dual Control) Workflows**:
   - Mandatory 4-eyes approval for sensitive operations: salary revisions, bank account changes, BGV Red/Amber exception approvals, and FnF payouts.
4. **Employee Offboarding & Full & Final (FnF) Settlement**:
   - Resignation/termination workflow, notice period buyout/recovery, asset clearance (IT/Admin), exit interview, FnF payroll run, and automated Relieving/Experience Letter generation.
5. **Notification & Template Engine**:
   - Centralized template-driven PDF generator (Offer, Joining, Payslip, Form 16) and multi-channel notifications (Email, SMS, In-App, Webhook).

### B. Non-Functional & Platform Additions
1. **Transactional Outbox Pattern + Idempotency**:
   - Prevents dual-write bugs between a microservice's local DB and Kafka/Dapr Pub/Sub. Every event consumer implements idempotency keys.
2. **Data Privacy & Compliance (DPDP Act / GDPR)**:
   - Field-level encryption (PII: PAN, Aadhaar/SSN, Bank Account, Salary) at rest, data masking in logs, consent tracking, and configurable retention/anonymization policies.
3. **WORM Document Vault**:
   - Legal contracts, BGV reports, and signed Form 16s stored in S3-compatible object storage with versioning, checksum verification (SHA-256), and Write-Once-Read-Many (WORM) retention locks.
4. **Resilience & Fault Tolerance**:
   - Dapr resiliency policies (retries with exponential backoff, circuit breakers, timeouts), Dead Letter Queues (DLQ) for failed Kafka events, and Redis cache stampede protection.
5. **Observability & Auditability**:
   - Immutable append-only Audit Log service capturing *who, what, when, old_value, new_value, correlation_id* across all services.
   - OpenTelemetry distributed tracing propagated from Angular -> Gateway -> Dapr Sidecar -> Microservices -> Kafka.

---

## 4. Non-Functional Requirements (NFR) Summary Targets

| Metric | Target | Notes |
| :--- | :--- | :--- |
| **Concurrent Users** | 100,000+ active; 1M+ total identities | Peak during appraisal cycles, Form 16 release, and campus hiring drives |
| **API Latency (P95)** | `< 200 ms` (reads), `< 500 ms` (writes) | Achieved via Redis Cache JAR + JDK 25 Virtual Threads |
| **Payroll Throughput** | 500,000 payslips in `< 30 mins` | Partitioned Kafka batch workers + async PDF generation |
| **Availability** | 99.95% (Core Portal & SSO) | Multi-AZ deployment, stateless services, Redis Cluster, Kafka Multi-Broker |
| **Security** | Zero-Trust mTLS (Dapr), RBAC+ABAC, PII Encryption | OWASP ASVS Level 2 compliance |

---

## 5. Complete Functional Requirements Specification (Core + Production Gaps)

| ID | Category | Requirement Description | Acceptance Criteria | Priority | Owning Service |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-01** | **Frontend & Gateway** | Angular SPA UI routed exclusively through a Spring Boot 4.0.2 (JDK 25) API Gateway using Dapr service invocation. | All UI API calls pass JWT to Gateway; Gateway routes via `daprd` with zero direct service URLs. | MVP | `api-gateway` |
| **FR-02** | **IAM, Clean Login & Dual SSO** | Separate User Management module powered by Keycloak supporting **SAML 2.0** (corporate IdP federation) and **OAuth 2.0 / OIDC** (SPA + API clients) with **RBAC** across IT/product company roles, clean login screen branding (`HRMS Portal — Complete HR Solution`), top-right header profile dropdown (Details, Manage Account, Change Photo, Sign Out), and a privileged role switcher restricted to `ROLE_SUPER_ADMIN`, `ROLE_HR_HEAD`, and `ROLE_VP_HEAD`. | Users see clean `HRMS Portal — Complete HR Solution` login branding; authenticate via SAML 2.0 or OIDC across all 10 IT/product roles; role switcher is rendered and enforced exclusively for `ROLE_SUPER_ADMIN`, `ROLE_HR_HEAD`, and `ROLE_VP_HEAD`. | MVP | `user-iam-service` + Keycloak |
| **FR-03** | **Hiring & JD Management** | End-to-end ATS: job requisitions, structured JD competency matrix (skills, experience, education), candidate pipeline, interview feedback, and offer approval. | Recruiters create JDs with mandatory criteria; candidate progression emits domain events to Kafka. | MVP | `recruitment-service` |
| **FR-04** | **Pre-Onboarding Risk, Audit & JD Check** | Mandatory pre-onboarding gate validating candidate profile against JD (`jd_match_score`), duplicate PAN/UAN/Aadhaar, cooling-off/non-compete, and sanction lists. | Onboarding is blocked until `jd_match_score >= threshold` or `ROLE_RISK_AUDITOR` approves exception. | MVP | `risk-audit-service` |
| **FR-05** | **Maker-Checker (Dual Control)** | 4-eyes approval workflow for high-risk actions: BGV Red/Amber exceptions, salary/bank revisions, and Full & Final (FnF) payouts. | Maker cannot self-approve; Checker sign-off is logged with timestamp and justification. | MVP | `risk-audit-service` / `payroll-statutory-service` |
| **FR-06** | **BGV Vendor Integration** | Outbound BGV case submission to third-party agencies and inbound HMAC-signed webhook updates per check (`EDUCATION`, `EMPLOYMENT`, `CRIMINAL`, `ADDRESS`, `UAN_HISTORY`). | Each BGV report PDF is SHA-256 hashed, stored in MinIO WORM, and updates candidate risk status in real time. | MVP | `bgv-service` |
| **FR-07** | **Onboarding & Legal Documents** | Digital generation, instant PDF download (Offer Letter and Appointment Letter), e-sign tracking, and archival of Offer Letter, Joining Letter, Appointment Letter, NDA, Employment Contract, and IP Assignment. | Both Offer Letter and Appointment Letter PDFs are generated on demand from versioned templates, downloadable in-browser (`application/pdf`), and locked in WORM storage. | MVP | `onboarding-docs-service` |
| **FR-08** | **Employee Master & Allocation** | Manage FTE/Contractor/Intern profiles, **Employee-Employer legal entity relationship**, reporting hierarchy, and **Bench / Billable / Shadow project allocation**. | Employee ID activated only after `onboarding.risk.cleared`; project allocation tracks utilization and client compliance. | MVP | `employee-master-service` |
| **FR-09** | **Payroll & Salary Engine** | Configurable CTC structures (Basic, HRA, Special, Variable, Shift Allowance), monthly payroll calculation, arrears, reimbursements, and payslip PDFs. | 500k payroll records processed via partitioned Kafka workers with idempotent persistence. | MVP | `payroll-statutory-service` |
| **FR-10** | **Statutory Compliance (EPFO, TAN, PAN, Form 16)** | Maintain Employer **TAN** & **EPFO Establishment Code**, Employee **PAN** & **UAN**, generate monthly **EPFO ECR** files, TDS deductions, and **Form 16 (Part A & B)**. | ECR file passes EPFO format validation; Form 16 PDFs are digitally signed and linked to employer TAN & employee PAN. | MVP (ECR/PAN/TAN) / Phase 2 (Form 16) | `payroll-statutory-service` |
| **FR-11** | **Timesheets, Leave & Shift** | Leave balances, shift rosters, on-call allowances, and client-billable timesheets integrated with Payroll (LOP/overtime/shift pay) and billing. | Approved timesheets & LOP days automatically sync to `payroll-statutory-service` before monthly cutoff. | Phase 2 | `time-attendance-service` |
| **FR-12** | **Offboarding & FnF Settlement** | Resignation/termination workflow, notice period buyout/recovery, IT/Admin asset clearance, FnF settlement calculation, and Relieving/Experience Letters. | Relieving letter & FnF payout released only after all departmental clearances and Checker approval. | Phase 2 | `employee-master-service` + `payroll-statutory-service` |
| **FR-13** | **Notification, Header Feed & PDF Engine** | Centralized template-driven PDF rendering and real-time event-driven notification pipeline (Transactional Outbox -> Kafka `hrms.notifications.events` -> `notification-pdf-service` -> SMTP/SES email dispatch + SSE/WebSocket header notification bar feed). | User mutations emit outbox events to `hrms.notifications.events`; emails dispatch with DPDP-redacted PII and in-app notifications stream to the header notification bar in real time; PDFs render asynchronously or via secure stream. | MVP | `notification-pdf-service` |
| **FR-14** | **Centralized Cache Governance** | Dedicated Redis Cache Management Service for key/TTL policy administration, manual/event eviction, and hit/miss observability across all services. | Admins can inspect/evict cache namespaces; domain mutations automatically invalidate stale L1/L2 entries. | MVP | `cache-management-service` |
| **FR-15** | **Immutable Audit Log** | Append-only audit trail capturing actor, role, action, entity, before/after diff, IP, and correlation ID across all microservices. | Audit records cannot be updated or deleted; exportable for statutory & ISO/SOC2 audits. | MVP | `audit-log-service` |

---

## 6. Complete Non-Functional Requirements Specification

| ID | Category | Requirement Description | Target / Verification Criteria | Priority |
| :--- | :--- | :--- | :--- | :--- |
| **NFR-01** | **Performance & Latency** | Low-latency API responses using JDK 25 Virtual Threads and L1/L2 caching (`hrms-cache-starter.jar`). | P95 read latency `< 200 ms`; P95 write latency `< 500 ms` under 100k concurrent users. | MVP |
| **NFR-02** | **High-Throughput Batching** | Event-driven horizontal scaling for burst workloads (monthly payroll, Form 16 release, campus hiring, BGV webhooks). | 500,000 payroll computations + PDF generation completed in `< 30 mins` via 32-partition Kafka workers. | MVP / Phase 3 |
| **NFR-03** | **Caching Optimization** | Shared `hrms-cache-starter.jar` providing deterministic keys, L1 Caffeine + L2 Redis Cluster, single-flight stampede locks, null-sentinel, and TTL jitter. | Cache hit ratio `>= 85%` on employee/RBAC/JD reads; zero DB stampede on key expiry. | MVP |
| **NFR-04** | **Data Isolation (DB-per-Service)** | Strict bounded-context database isolation; no cross-service SQL joins or shared schemas. | Each microservice connects only to its dedicated PostgreSQL DB; cross-service reads use Dapr or Kafka projections. | MVP |
| **NFR-05** | **Eventual Consistency & Reliability** | Zero dual-write data loss between local PostgreSQL commits and Kafka event publication. | **Transactional Outbox Pattern** + idempotent consumers (`event_id` deduplication) + `<topic>.dlq` after 3 retries. | MVP |
| **NFR-06** | **Security & Zero-Trust Mesh** | Mutual TLS (mTLS) between all services via Dapr; secrets stored in HashiCorp Vault; WAF & Redis rate limiting at API Gateway. | Zero plaintext secrets in configs/images; all internal Dapr traffic encrypted via mTLS. | MVP |
| **NFR-07** | **PII Encryption & Privacy (DPDP/GDPR)** | Field-level encryption (AES-256-GCM) for sensitive PII (PAN, Aadhaar, Bank Account, Salary), log masking, and configurable data retention/anonymization. | PII fields encrypted at rest; no raw PAN/salary appears in application logs; anonymization job supports right-to-erasure. | MVP (Encryption) / Phase 3 (Retention) |
| **NFR-08** | **WORM Document Integrity** | Legal contracts, BGV reports, and signed Form 16s stored in S3/MinIO with Write-Once-Read-Many (WORM) retention and SHA-256 checksums. | Documents cannot be overwritten/deleted during retention period; checksum verified on download. | MVP |
| **NFR-09** | **Resilience & Fault Tolerance** | Graceful degradation under downstream or vendor failures using Dapr resiliency policies. | Circuit breakers open on 5xx threshold; exponential backoff retries; BGV webhook polling fallback. | MVP |
| **NFR-10** | **Observability & Tracing** | End-to-end distributed tracing (W3C TraceContext), structured JSON logs, and Prometheus/Grafana dashboards. | 100% trace propagation from Angular -> Gateway -> Dapr -> Microservices -> Kafka. | MVP |
| **NFR-11** | **Availability & Disaster Recovery** | Multi-AZ stateless deployment with automated failover for PostgreSQL, Redis Cluster, Kafka, and Keycloak. | `99.95%` availability SLA; `RPO <= 5 mins`, `RTO <= 30 mins`. | Phase 3 |
| **NFR-12** | **Tech Stack & Maintainability** | Standardized on **JDK 25**, **Spring Boot 4.0.2**, **Angular 19+**, and **Dapr** with automated CI/CD & Testcontainers integration suite. | All services build against shared parent BOM and pass contract/Testcontainers checks before merge. | MVP |
