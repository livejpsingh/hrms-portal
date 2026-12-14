# Enterprise HRMS Portal — Microsoft Azure Architecture Diagrams

Visual diagrams corresponding to [azure-infra-design.md](./azure-infra-design.md) and the 10-pillar Microsoft Azure architecture reference model.

---

## 1. High-Level Azure Reference Architecture

```mermaid
flowchart TB
    subgraph Users["Enterprise Users & External B2B"]
        EMP["Employees / Managers / HR / Finance / Admin"]
        BGV["External BGV Vendors (Webhook)"]
    end

    subgraph Edge["1. Global Edge & Identity"]
        AFD["Azure Front Door + WAF"]
        SWA["Azure Static Web Apps<br/>(Angular 19+ SPA)"]
        ENTRA["Microsoft Entra ID<br/>(OIDC / SAML 2.0 / MFA)"]
    end

    subgraph VNet["2. Regional Spoke VNet (Central India)"]
        subgraph Ingress["Ingress & API Layer"]
            APPGW["Azure Application Gateway (WAF v2)"]
            APIM["Azure API Management /<br/>Spring Cloud Gateway"]
        end

        subgraph Compute["3. Compute & Service Mesh (ACA / AKS + Managed Dapr)"]
            IAM["user-iam-service (8081)"]
            REC["recruitment-service (8083)"]
            RISK["risk-audit-service (8084)"]
            BGVS["bgv-service (8085)"]
            ONB["onboarding-docs-service (8086)"]
            EMP_S["employee-master-service (8087)"]
            PAY["payroll-statutory-service (8088)"]
            TIME["time-attendance-service (8091)"]
            NOTIF["notification-pdf-service (8090)"]
            CACHE["cache-management-service (8082)"]
            AUDIT["audit-log-service (8089)"]
        end

        subgraph Messaging["4. Event Streaming & Email"]
            EH["Azure Event Hubs<br/>(Kafka Protocol :9093)"]
            SB["Azure Service Bus<br/>(DLQ & Commands)"]
            ACS["Azure Communication Services<br/>(Transactional Email)"]
        end

        subgraph Data["5. Private-Endpoint Data & WORM Storage"]
            PG["Azure Database for PostgreSQL<br/>(Flexible Server - DB per Service)"]
            REDIS["Azure Cache for Redis<br/>(L2 Cache & Pub/Sub Invalidation)"]
            BLOB["Azure Blob Storage<br/>(Immutable WORM Vault)"]
            KV["Azure Key Vault<br/>(Secrets & Managed Identity)"]
        end
    end

    subgraph Obs["6. Monitoring, Security & DevOps"]
        MON["Azure Monitor & App Insights<br/>(OpenTelemetry)"]
        GRAF["Azure Managed Grafana"]
        DEF["Microsoft Defender for Cloud"]
        ACR["Azure Container Registry +<br/>GitHub Actions / Bicep (ARM)"]
    end

    EMP --> AFD
    BGV --> AFD
    AFD --> SWA
    AFD --> ENTRA
    AFD --> APPGW
    APPGW --> APIM
    APIM --> Compute
    Compute <--> EH
    Compute <--> SB
    NOTIF --> ACS
    Compute --> PG
    Compute --> REDIS
    ONB --> BLOB
    BGVS --> BLOB
    PAY --> BLOB
    Compute --> KV
    Compute --> MON
    MON --> GRAF
    ACR --> Compute
    DEF -.-> VNet
```

---

## 2. End-to-End Request, PDF Generation & Email Notification Flow

```mermaid
sequenceDiagram
    autonumber
    actor HR as HR Ops / Recruiter
    participant SWA as Azure Static Web Apps (Angular)
    participant ENTRA as Microsoft Entra ID
    participant APIM as APIM / API Gateway
    participant ONB as onboarding-docs-service
    participant BLOB as Azure Blob (WORM)
    participant EH as Azure Event Hubs (Kafka)
    participant NOTIF as notification-pdf-service
    participant ACS as Azure Communication Services

    HR->>SWA: Open HRMS Portal & Click Sign In
    SWA->>ENTRA: OIDC PKCE / SAML 2.0 Redirect
    ENTRA-->>SWA: ID & Access Token (RBAC Roles)
    SWA->>APIM: GET /api/v1/iam/me (Bearer JWT)
    APIM-->>SWA: User Profile + Permissions

    HR->>SWA: Generate Offer / Appointment Letter PDF
    SWA->>APIM: POST /api/v1/onboarding/documents/generate
    APIM->>ONB: Forward with X-User-Id / X-User-Roles
    ONB->>BLOB: Store PDF with WORM Retention & SHA-256
    ONB->>EH: Publish onboarding.document.generated
    ONB-->>SWA: 201 Created + Downloadable PDF

    EH->>NOTIF: Consume Event (Idempotent)
    NOTIF->>ACS: Dispatch Real Email Notification
    ACS-->>HR: Email Delivered + Header Notification Updated
```

---

## 3. Hub-Spoke VNet & Private Endpoint Topology

```mermaid
flowchart LR
    Internet((Internet)) --> AFD["Azure Front Door + WAF"]
    Corp((Corporate On-Prem)) -->|ExpressRoute / VPN| Hub

    subgraph Hub["Hub VNet (10.10.0.0/16)"]
        FW["Azure Firewall"]
        BAS["Azure Bastion"]
        VGW["VPN / ExpressRoute GW"]
    end

    subgraph Spoke["HRMS Production Spoke VNet (10.20.0.0/16)"]
        subgraph Sub1["snet-appgw"]
            AGW["Application Gateway WAF v2"]
        end
        subgraph Sub2["snet-compute"]
            ACA["Azure Container Apps / AKS<br/>+ Managed Dapr Sidecars"]
        end
        subgraph Sub3["snet-private-endpoints"]
            PE1["PE: Azure PostgreSQL"]
            PE2["PE: Azure Cache for Redis"]
            PE3["PE: Azure Event Hubs"]
            PE4["PE: Azure Blob (WORM)"]
            PE5["PE: Azure Key Vault"]
        end
    end

    AFD --> AGW
    AGW --> ACA
    ACA --> Sub3
    Hub <-->|VNet Peering| Spoke
```
