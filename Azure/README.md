# HRMS Portal — Microsoft Azure Cloud Architecture & Migration Blueprint

This folder contains the **Microsoft Azure infrastructure design** and **architecture diagrams** for migrating the **Enterprise HRMS Portal** from its local Docker Compose / open-source stack to managed Microsoft Azure services.

> **Reference Model:** Structured around the core Microsoft Azure architecture component pillars (*Azure Regions, Azure Resource Manager, Compute, Networking, Storage, Databases, Identity & Access Management, Monitoring & Management, Security, and DevOps*) per [Microsoft Azure Architecture Component](https://medium.com/@eyad9abd/microsoft-azure-architecture-component-6cc6eea7ae41).

## Contents

| File | Description |
| :--- | :--- |
| [azure-infra-design.md](./azure-infra-design.md) | Complete 1-to-1 alternative tool mapping, VNet/Private Endpoint networking, WORM/DPDP security, HA/DR, and Dev vs Prod sizing. |
| [azure-architecture-diagram.md](./azure-architecture-diagram.md) | Mermaid architecture, sequence, and network topology diagrams for GitHub/IDE rendering. |
| [azure-architecture-diagram.html](./azure-architecture-diagram.html) | Interactive browser-ready visual architecture diagram with layer filters and component mapping inspector. |
| [hrms-azure-architecture.drawio](./hrms-azure-architecture.drawio) | Editable Draw.io (`diagrams.net`) architecture diagram file with all Azure layers, VNet subnets, and connectors. |
