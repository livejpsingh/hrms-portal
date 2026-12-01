# Enterprise HRMS Portal — Architecture, System Design & Delivery Plan

Production-grade Human Resource Management System (HRMS) designed for large-scale **IT Service-based enterprises** (comparable to TCS, HCL, Wipro) supporting hundreds of thousands of employees, contractors, and millions of candidate/alumni records.

## Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | Angular (Latest, Standalone + Signals) | Modular SPA with lazy-loaded feature domains, SSO integration |
| **API Gateway** | Spring Boot 4.2.0 + Spring Cloud Gateway (JDK 25) | Edge routing, rate limiting, JWT/SAML token relay, Dapr ingress |
| **Service Mesh / Runtime** | Dapr (Distributed Application Runtime) | Service-to-service invocation, Pub/Sub, Secrets, State, mTLS, Tracing |
| **Backend Services** | Spring Boot 4.2.0 + JDK 25 (Virtual Threads) | Independent domain microservices with Database-per-Service |
| **IAM / SSO / RBAC** | Keycloak (Open Source) | SAML 2.0 + OAuth 2.0 / OIDC, RBAC, MFA, Federation |
| **Distributed Caching** | Redis + Dedicated Cache Service + `hrms-cache-starter` JAR | Centralized key/value & TTL governance + shared client library |
| **Event Streaming** | Apache Kafka (via Dapr Pub/Sub) | High-throughput async events, payroll batching, BGV webhooks, audit |
| **Databases** | PostgreSQL (per service) + Object Storage (MinIO/S3) | Transactional isolation per bounded context + WORM document vault |
| **Observability** | OpenTelemetry, Prometheus, Grafana, Loki | Distributed tracing, metrics, centralized structured logging |

## Documentation Index

1. [00 — Requirement Understanding & Production Gap Analysis](docs/00-requirement-understanding-and-gaps.md)
2. [01 — High-Level Design (HLD) & System Architecture](docs/01-architecture-and-hld.md)
3. [02 — Low-Level Design (LLD): Services, Data, Cache JAR & IAM](docs/02-lld-services-and-data.md)
4. [03 — Sequence Diagrams](docs/03-sequence-diagrams.md)
5. [04 — ADR: Apache Kafka vs RabbitMQ for Million-User Scale](docs/04-adr-kafka-vs-rabbitmq.md)
6. [05 — JIRA Epics & User Stories (MVP & Full Scope)](docs/05-jira-epics-and-stories.md)
7. [06 — Implementation Roadmap & Delivery Plan](docs/06-roadmap.md)
8. [Sample Data Workbook (Excel)](data/hrms-sample-data.xlsx) — 13-sheet relational sample dataset across all microservices for dev/QA seeding.
8. [Sample Data Workbook (Excel)](data/hrms-sample-data.xlsx) — 13-sheet relational sample dataset across all microservices for dev/QA seeding.

9. [Frontend Documentation (Angular + Tailwind CSS + Keycloak SSO)](docs/front-end-docs/README.md) — Frontend architecture, single-screen SSO login, RBAC dashboards, API contracts, and DPDP/GDPR security spec.
9. [Frontend Documentation (Angular + Tailwind CSS + Keycloak SSO)](docs/front-end-docs/README.md) — Frontend architecture, single-screen SSO login, RBAC dashboards, API contracts, and DPDP/GDPR security spec.

