# Enterprise HRMS Portal — Microsoft Azure Infrastructure Design

## 1. Executive Summary

This document defines the target **Microsoft Azure** production architecture for the **Enterprise HRMS Portal** (Angular SPA, Spring Boot 4 / JDK 25 microservices, Dapr service mesh, PostgreSQL, Redis, Kafka, Keycloak, Vault, MinIO WORM storage, and OpenTelemetry). Every self-hosted/Docker component in [infra/docker-compose.yml](../infra/docker-compose.yml) is mapped to a **managed, enterprise-grade Azure PaaS alternative** to minimize operational overhead while meeting **DPDP Act**, **OWASP ASVS Level 2**, and **WORM compliance** requirements.

---

## 2. Alternative Tool Mapping (Local / Open-Source -> Microsoft Azure)

| Layer / Pillar | Current Local / Open-Source Stack | Microsoft Azure Alternative | Why This Alternative & Migration Notes |
| :--- | :--- | :--- | :--- |
| **Global Edge & CDN** | Direct `localhost:4200` / Nginx | **Azure Front Door (Standard/Premium)** + **WAF** | Global Layer-7 load balancing, SSL/TLS offload, DDoS protection, and OWASP WAF rules at Microsoft PoPs. |
| **Frontend Hosting** | `hrms-frontend` (Angular + Nginx container) | **Azure Static Web Apps** (or **Azure Blob Static Website** behind Front Door) | Zero-server hosting for the Angular 19+ SPA with global edge distribution and custom domains. |
| **Regional Ingress & Gateway** | `api-gateway` (Spring Cloud Gateway) + Nginx `/api/` proxy | **Azure Application Gateway (WAF v2)** + **Azure API Management (APIM)** *(or retain Spring Cloud Gateway inside ACA/AKS)* | Regional L7 routing, JWT validation (`validate-jwt`), rate limiting, and internal VNet ingress. |
| **Compute & Service Mesh** | 11 Spring Boot 4 / JDK 25 Docker containers + **Dapr** | **Azure Container Apps (ACA)** *(with built-in managed Dapr)* **or Azure Kubernetes Service (AKS)** | **ACA** provides native managed Dapr sidecars (service invocation, Pub/Sub, resiliency, mTLS) with scale-to-zero; **AKS** fits large multi-cluster enterprise workloads. |
| **Container Registry** | Local Docker Desktop images | **Azure Container Registry (ACR Premium)** | Private geo-replicated OCI image registry with Defender vulnerability scanning. |
| **Identity & Access (IAM)** | **Keycloak 26** (OIDC + SAML 2.0 + RBAC + MFA) | **Microsoft Entra ID** (Workforce SSO) + **Entra External ID** (Candidates/Alumni) | Native SAML 2.0 / OIDC federation, Conditional Access, MFA, and app-role claims (`ROLE_EMPLOYEE`, `ROLE_HR_HEAD`, etc.). |
| **Relational Databases** | **PostgreSQL 16** (Database-per-Service: `hrms_iam_db`, `hrms_employee_db`, `hrms_payroll_db`, etc.) | **Azure Database for PostgreSQL — Flexible Server** | Managed PostgreSQL 16 with Zone-Redundant HA, automated backups, and Private Endpoint VNet isolation. |
| **Distributed Cache** | **Redis 7** (`hrms-redis` + L1 Caffeine) | **Azure Cache for Redis** (Premium / Enterprise) | Managed L2 cache, Spring Cloud Gateway rate-limiting store, and Redis Pub/Sub L1 invalidation channel (`hrms:cache:invalidation`). |
| **Event Streaming & Pub/Sub** | **Apache Kafka 3.8** (`hrms.notifications.events`, payroll batches) | **Azure Event Hubs (with Kafka surface)** + **Azure Service Bus** | Event Hubs exposes a Kafka-compatible endpoint (`:9093`), allowing Dapr `pubsub.kafka` to work with zero code changes; Service Bus handles DLQ & Maker-Checker commands. |
| **WORM Document Vault** | **MinIO / RustFS** (`hrms-onboarding-docs`, `hrms-bgv-reports`, `hrms-form16-vault`, `hrms-contracts`) | **Azure Blob Storage** with **Immutable Storage (WORM)** | Time-based retention policies and legal holds for Offer/Appointment letters, BGV reports, and Form 16s; S3-compatible/Azure SDK adapter. |
| **Secrets & Encryption** | **HashiCorp Vault 1.18** | **Azure Key Vault** (Standard / Managed HSM) | Stores DB credentials, webhook HMAC secrets, and signing keys; accessed via **Azure Managed Identity** (no static secrets in env vars). |
| **Email & Notifications** | Simulated / SMTP in `notification-pdf-service` | **Azure Communication Services (Email)** | Managed transactional email dispatch triggered by `hrms.notifications.events` with delivery status webhooks. |
| **Observability & Tracing** | **OpenTelemetry Collector** + **Zipkin** + Prometheus/Loki | **Azure Monitor** + **Application Insights** + **Azure Managed Grafana** | Native OpenTelemetry (OTLP) ingestion, distributed tracing (`trace_id`), Log Analytics, and Prometheus/Grafana dashboards. |
| **Security & Governance** | Manual Docker network isolation | **Microsoft Defender for Cloud** + **Azure Policy** + **ARM / Bicep** | Continuous posture scoring, container/SQL threat protection, and declarative IaC deployment via **Azure Resource Manager (ARM)**. |
| **DevOps & CI/CD** | GitHub Actions (`ci.yml`, `cd.yml`) | **GitHub Actions** + **Azure DevOps / OIDC Federated Credentials** | Passwordless OIDC deployment from GitHub Actions into ACR and ACA/AKS. |

---

## 3. Azure Architecture Pillars (Aligned to Reference Model)

1. **Azure Regions & Availability Zones:**
   - Primary Region: **Central India** (for DPDP Act data residency) with **Availability Zones 1, 2, 3**.
   - DR / Paired Region: **South India** (geo-redundant Blob GRS and PostgreSQL read replica).
2. **Azure Resource Manager (ARM) & IaC:**
   - Resource Groups segmented by lifecycle: `rg-hrms-network-prod`, `rg-hrms-data-prod`, `rg-hrms-compute-prod`, `rg-hrms-observability-prod`.
   - Provisioned declaratively with **Bicep** or **Terraform**.
3. **Networking (Hub-Spoke VNet):**
   - **Hub VNet (`10.10.0.0/16`):** Azure Firewall, Bastion, VPN/ExpressRoute Gateway (for corporate SAML IdP / on-prem HR feeds).
   - **Spoke VNet (`10.20.0.0/16`):**
     - `snet-appgw`: Application Gateway WAF v2.
     - `snet-compute`: Azure Container Apps Environment / AKS nodes.
     - `snet-data`: Private Endpoints for PostgreSQL, Redis, Event Hubs, Blob Storage, Key Vault (zero public internet exposure).
4. **Identity & Security:**
   - **Microsoft Entra ID** issues JWTs with RBAC roles (`ROLE_EMPLOYEE`, `ROLE_MANAGER`, `ROLE_HR_OPS`, `ROLE_HR_RECRUITER`, `ROLE_HR_HEAD`, `ROLE_VP_HEAD`, `ROLE_FINANCE`, `ROLE_RISK_AUDITOR`, `ROLE_SUPER_ADMIN`).
   - **Workload Managed Identities** eliminate database/Key Vault passwords from container specs.
5. **Observability:**
   - All Spring Boot 4 services export OTLP traces/metrics to **Azure Monitor OpenTelemetry**, correlated end-to-end with `trace_id` in **Application Insights** and **Azure Managed Grafana**.

---

## 4. Environment Sizing Recommendations

| Component | Dev / QA Environment | Production Enterprise (100k+ Employees) |
| :--- | :--- | :--- |
| **Compute** | Azure Container Apps (Consumption plan, min 0–1 replicas) | Azure Container Apps (Dedicated Workload Profiles) or AKS (Multi-AZ node pools) |
| **PostgreSQL** | Flexible Server Burstable (`B2ms`), Single-AZ | Flexible Server General Purpose (`D8ds_v5`), Zone-Redundant HA + Read Replica |
| **Redis** | Basic / Standard `C1` | Premium / Enterprise `E10` with clustering & geo-replication |
| **Event Hubs** | Standard (1–2 Throughput Units) | Dedicated / Premium (Auto-inflate + Kafka endpoint) |
| **Blob Storage** | Standard LRS + WORM policy | Standard ZRS / GZRS + Immutable WORM time-based retention |
