# 03 — Sequence Diagrams

**Last Updated:** 2026-12-29

## 1. SSO Authentication (Keycloak OIDC + SAML 2.0 Federation) & Dapr RBAC Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Employee / HR (Browser)
    participant ANG as Angular SPA
    participant KC as Keycloak IAM
    participant CORP as Corporate IdP (SAML 2.0)
    participant GW as Spring Boot 4.2 API Gateway
    participant DAPR as Dapr Sidecar Mesh
    participant EMP as Employee Service (+Cache JAR)

    User->>ANG: Access HRMS Portal
    ANG->>KC: Redirect /auth (OIDC + PKCE)
    alt Enterprise SAML Federation
        KC->>CORP: SAML 2.0 AuthnRequest
        CORP-->>KC: Signed SAML Assertion (Email, Groups)
        KC->>KC: Map SAML Groups -> HRMS RBAC Roles
    else Direct Keycloak Login
        KC->>User: Login + MFA Challenge
        User-->>KC: Credentials + OTP
    end
    KC-->>ANG: Authorization Code -> Exchange for JWT (Access + Refresh)
    ANG->>GW: GET /api/v1/employees/EMP104928 (Bearer JWT)
    GW->>KC: Verify JWT Signature (Cached JWKS) & Check RBAC
    GW->>DAPR: Invoke employee-master-service/internal/employees/EMP104928 (mTLS + TraceID)
    DAPR->>EMP: Forward Request (X-User-Roles, X-Tenant-Id)
    EMP-->>DAPR: 200 OK (Employee DTO)
    DAPR-->>GW: 200 OK
    GW-->>ANG: 200 OK
```

---

## 2. Hiring -> Pre-Onboarding Risk & JD Audit -> BGV -> Offer & Joining Letter

```mermaid
sequenceDiagram
    autonumber
    actor HR as HR Recruiter
    actor AUD as Risk Auditor (Checker)
    participant REC as Recruitment & JD Service
    participant RISK as Risk & Audit Service
    participant BGV as BGV Service
    participant EXT as External BGV Vendor
    participant ONB as Onboarding & Legal Docs
    participant KAFKA as Apache Kafka (via Dapr)

    HR->>REC: Shortlist Candidate & Trigger Pre-Onboarding
    REC->>KAFKA: Publish candidate.selected (JD_ID, Candidate_Profile)
    KAFKA-->>RISK: Consume candidate.selected
    RISK->>RISK: Run JD Match Score + Duplicate PAN/UAN + Conflict Check
    KAFKA-->>BGV: Consume candidate.selected
    BGV->>EXT: Submit BGV Case (Education, Employment, Criminal, UAN)
    EXT-->>BGV: 202 Accepted (Case_ID)

    loop Per BGV Check Update
        EXT->>BGV: Signed Webhook (Report PDF + Check Status)
        BGV->>BGV: Verify HMAC, Store PDF in MinIO WORM
        BGV->>KAFKA: Publish bgv.report.updated (GREEN/AMBER/RED)
    end

    KAFKA-->>RISK: Consume bgv.report.updated
    alt Risk = HIGH or BGV = AMBER/RED
        RISK->>AUD: Notify Checker for Maker-Checker Review
        AUD->>RISK: Approve Exception with Audit Justification
    end
    RISK->>KAFKA: Publish onboarding.risk.cleared

    KAFKA-->>ONB: Consume onboarding.risk.cleared
    ONB->>ONB: Generate Offer Letter, NDA, Joining Letter (PDF + E-Sign)
    ONB->>KAFKA: Publish onboarding.letters.issued
```

---

## 3. Distributed Cache-Aside & Cross-Service Invalidation (`hrms-cache-starter.jar`)

```mermaid
sequenceDiagram
    autonumber
    participant SVC as Any Microservice
    participant JAR as hrms-cache-starter.jar (L1 Caffeine)
    participant REDIS as Redis Cluster (L2)
    participant DB as Service PostgreSQL
    participant CACHE_SVC as Cache Management Service
    participant KAFKA as Apache Kafka

    SVC->>JAR: getOrLoad("emp:profile:EMP104928")
    JAR->>JAR: Check L1 Caffeine
    alt L1 Hit
        JAR-->>SVC: Return Cached DTO (< 1ms)
    else L1 Miss
        JAR->>REDIS: GET hrms:prod:employee:profile:EMP104928
        alt L2 Hit
            REDIS-->>JAR: Return JSON/Kryo Payload
            JAR->>JAR: Populate L1 & Return
        else L2 Miss (Stampede Protected)
            JAR->>JAR: Acquire Local + Redis NX Lock
            JAR->>DB: SELECT * FROM employee WHERE id = 'EMP104928'
            DB-->>JAR: Row Data
            JAR->>REDIS: SETEX (TTL + 10% Jitter)
            JAR-->>SVC: Return DTO
        end
    end

    Note over SVC,KAFKA: Mutation & Cross-Service Invalidation
    SVC->>DB: UPDATE employee SET designation = 'Architect'
    SVC->>KAFKA: Publish employee.updated
    KAFKA-->>CACHE_SVC: Consume employee.updated
    CACHE_SVC->>REDIS: DEL hrms:prod:employee:profile:EMP104928
    CACHE_SVC->>REDIS: PUBLISH hrms:cache:invalidation ("emp:profile:EMP104928")
    REDIS-->>JAR: Evict L1 Caffeine across all Pods
```

---

## 4. High-Throughput Payroll Run, EPFO ECR & Form 16 Generation

```mermaid
sequenceDiagram
    autonumber
    actor PAY_ADM as Payroll Admin
    participant PAY as Payroll & Statutory Service
    participant TIME as Time & Attendance Service
    participant KAFKA as Apache Kafka (32 Partitions)
    participant WORKER as Payroll Batch Workers (JDK 25 VT)
    participant PDF as Notification & PDF Engine
    participant MINIO as MinIO WORM Vault

    PAY_ADM->>PAY: Initiate Monthly Payroll Batch (500,000 Employees)
    PAY->>TIME: Fetch Approved LOP & Shift Allowances (Dapr)
    PAY->>KAFKA: Emit 500,000 payroll.compute.requested (Key: employee_id)
    par Partitioned Parallel Processing
        KAFKA-->>WORKER: Consume Batch (Virtual Threads)
        WORKER->>WORKER: Compute CTC, EPF (12%), PT, TDS (PAN/TAN)
        WORKER->>WORKER: Persist PAYROLL_RECORD (Idempotent)
        WORKER->>KAFKA: Emit payroll.computed
    end
    KAFKA-->>PDF: Consume payroll.computed
    PDF->>PDF: Render Payslip / Form 16 PDF + Digital Signature
    PDF->>MINIO: Store Signed PDF (WORM)
    PAY->>PAY: Aggregate EPFO ECR File & Form 24Q Summary
```


---

## 5. Offboarding, Asset Clearance, FnF Settlement (Maker-Checker) & Immutable Audit (`FR-05, FR-12, FR-15`)

```mermaid
sequenceDiagram
    autonumber
    actor EMP as Employee
    actor CHK as Payroll Checker
    participant EMP_SVC as Employee Master Service
    participant TIME as Time & Attendance Service
    participant PAY as Payroll & Statutory Service
    participant ONB as Onboarding & Docs Service
    participant MINIO as MinIO WORM Vault
    participant KAFKA as Apache Kafka
    participant AUD as Audit Log Service

    EMP->>EMP_SVC: Submit Resignation
    EMP_SVC->>KAFKA: Emit employee.offboarding.initiated
    par Parallel Clearances & Cutoff
        EMP_SVC->>EMP_SVC: Track IT, Admin & Project KT Clearances
        TIME->>KAFKA: Emit time.fnf.leave_balance (Encashment / LOP)
    end
    EMP_SVC->>KAFKA: Emit employee.clearance.completed
    KAFKA-->>PAY: Consume clearance + leave_balance
    PAY->>PAY: Compute FnF (Salary, Leave Encashment, Gratuity, Notice Recovery)
    PAY->>CHK: Request Maker-Checker Approval (FR-05)
    CHK->>PAY: Approve FnF Payout
    PAY->>KAFKA: Emit payroll.fnf.settled
    KAFKA-->>ONB: Consume payroll.fnf.settled
    ONB->>MINIO: Generate & Lock Relieving + Experience Letters (WORM)
    KAFKA-->>AUD: Consume all offboarding & FnF events (Append-Only)
```

---

## 6. User Change Action -> Transactional Outbox -> Kafka -> Real Email Trigger & Header Notification Push (`FR-13, HRMS-905`)

```mermaid
sequenceDiagram
    autonumber
    actor User as Authenticated User (Angular SPA)
    participant GW as Spring Boot 4.0.2 API Gateway
    participant SVC as Domain Microservice (e.g. onboarding-docs / iam / risk)
    participant DB as Service PostgreSQL (ACID + Outbox)
    participant KAFKA as Apache Kafka (hrms.notifications.events)
    participant NOTIF as notification-pdf-service
    participant NOTIFDB as hrms_notif_db (processed_events + notification_log)
    participant SMTP as SMTP / AWS SES Provider
    participant STREAM as SSE / WebSocket (/api/v1/notifications/stream)

    User->>GW: Perform Action (e.g., Generate Offer PDF / Save Profile / Approve Risk)
    GW->>SVC: Invoke via Dapr mTLS (Bearer JWT + X-User-Id + Traceparent)
    SVC->>DB: BEGIN TX -> Commit Domain State + INSERT outbox_events
    DB-->>SVC: COMMIT OK
    SVC-->>GW: 200 / 202 Response
    GW-->>User: Immediate UI Confirmation

    Note over DB,KAFKA: Asynchronous Zero-Dual-Write Outbox Relay
    SVC->>KAFKA: Publish to hrms.notifications.events (Dapr Pub/Sub)

    KAFKA-->>NOTIF: Consume Event (eventId, actor, recipient, screenId, templateCode)
    NOTIF->>NOTIFDB: Check processed_events(eventId) for Idempotency
    alt New Event
        NOTIF->>NOTIF: Render Template (PII-Redacted per DPDP Act)
        NOTIF->>SMTP: Send Real Email (JavaMailSender / AWS SES)
        SMTP-->>NOTIF: 250 OK (providerMessageId)
        NOTIF->>NOTIFDB: INSERT notification_log (email_status=DISPATCHED, read_flag=false) + processed_events
        NOTIF-->>STREAM: Push Notification Event (title, message, screenId, emailDispatch)
        STREAM-->>User: Update Header Notification Bar + Unread Badge + Email Dispatched Pill
    else Duplicate Event
        NOTIF-->>KAFKA: Ack & Skip (Idempotent No-Op)
    end
```

### Key Reliability & Privacy Invariants
- **Transactional Outbox (`NFR-05`)**: No email or header notification is emitted if the business database transaction rolls back.
- **Idempotency & DLQ**: Duplicate Kafka deliveries never trigger duplicate emails (`processed_events` PK check); transient SMTP/SES outages retry 3 times with exponential backoff before routing to `hrms.notifications.events.dlq`.
- **DPDP Act PII Redaction (`NFR-07`)**: Email subjects and bodies omit raw PAN, Aadhaar, Bank Account numbers, and CTC figures, directing the user back to the authenticated portal (`SCR-*`) for masked/audit-logged inspection.
