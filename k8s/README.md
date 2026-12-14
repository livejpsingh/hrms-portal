# HRMS Portal — Kubernetes Deployment & Image Management

This folder contains Kustomize-ready Kubernetes manifests for all **12 Spring Boot microservices** and the **Angular + Nginx frontend** (`hrms-portal/hrms-portal-ui`).

## 1. Local Docker Desktop Kubernetes (Hybrid Mode)

1. Enable **Kubernetes** in Docker Desktop Settings.
2. Start backing infrastructure (Postgres, Redis, Kafka, Keycloak, MinIO, Vault) via Docker Compose:
   ```powershell
   .\infra\start-infrastructure.bat
   ```
3. Build all 13 container images locally (Docker Desktop K8s shares the local Docker daemon):
   ```powershell
   docker build -t hrms-portal/hrms-portal-ui:latest -f frontend/Dockerfile frontend
   docker build -t hrms-portal/api-gateway:latest -f backend/api-gateway/Dockerfile backend
   docker build -t hrms-portal/user-iam-service:latest -f backend/user-iam-service/Dockerfile backend
   docker build -t hrms-portal/cache-management-service:latest -f backend/cache-management-service/Dockerfile backend
   docker build -t hrms-portal/recruitment-service:latest -f backend/recruitment-service/Dockerfile backend
   docker build -t hrms-portal/risk-audit-service:latest -f backend/risk-audit-service/Dockerfile backend
   docker build -t hrms-portal/bgv-service:latest -f backend/bgv-service/Dockerfile backend
   docker build -t hrms-portal/onboarding-docs-service:latest -f backend/onboarding-docs-service/Dockerfile backend
   docker build -t hrms-portal/employee-master-service:latest -f backend/employee-master-service/Dockerfile backend
   docker build -t hrms-portal/payroll-statutory-service:latest -f backend/payroll-statutory-service/Dockerfile backend
   docker build -t hrms-portal/audit-log-service:latest -f backend/audit-log-service/Dockerfile backend
   docker build -t hrms-portal/notification-pdf-service:latest -f backend/notification-pdf-service/Dockerfile backend
   docker build -t hrms-portal/time-attendance-service:latest -f backend/time-attendance-service/Dockerfile backend
   ```
4. Apply the Kubernetes manifests:
   ```powershell
   kubectl apply -k k8s/
   kubectl -n hrms-portal get pods
   ```
5. Access locally (if NGINX Ingress Controller is not installed, port-forward directly):
   ```powershell
   kubectl -n hrms-portal port-forward svc/hrms-frontend 4200:80
   kubectl -n hrms-portal port-forward svc/hrms-api-gateway 8080:8080
   ```

## 2. Rolling Updates & Rollbacks (Image Lifecycle)

- **Deploy a new image tag (zero-downtime rolling update):**
  ```powershell
  kubectl -n hrms-portal set image deployment/api-gateway api-gateway=<registry>/hrms-portal/api-gateway:<git-sha>
  kubectl -n hrms-portal rollout status deployment/api-gateway
  ```
- **Rollback to previous revision:**
  ```powershell
  kubectl -n hrms-portal rollout undo deployment/api-gateway
  ```

## 3. Production / AKS Notes

- Attach Azure Container Registry to AKS: `az aks update -n <aks-name> -g <rg> --attach-acr <acr-name>`
- Replace `host.docker.internal` in `01-configmap.yaml` with managed Azure PaaS endpoints (Azure PostgreSQL, Azure Redis, Entra ID, Azure Blob WORM) and replace `02-secret.yaml` with Azure Key Vault CSI Driver / External Secrets.
