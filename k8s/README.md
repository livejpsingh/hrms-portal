# HRMS Portal — Kubernetes Deployment & Image Management

This folder contains Kustomize-ready Kubernetes manifests for all **12 Spring Boot microservices** and the **Angular + Nginx frontend** (`localhost/hrms-portal/hrms-portal-ui`).

## 1. Local Kubernetes with Podman and kind

Prepare [local infrastructure](../LOCAL_SETUP.md) first. Install kind and kubectl. Create the cluster once, then run the launcher from the repository root. It builds and imports images into the local kind node. Check the endpoints in 01-configmap.yaml and 03-dapr-components.yaml from inside the cluster before use. If pods cannot resolve `host.containers.internal`, configure a reachable host address in both files. Kafka must advertise that same address for the external listener. Set `$env:KAFKA_HOST` to the reachable address before running the launcher.

```powershell
$env:KIND_EXPERIMENTAL_PROVIDER = "podman"
kind create cluster --name hrms
.\k8s\start.bat
```

Access locally (if NGINX Ingress Controller is not installed, port-forward directly):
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
- Replace `host.containers.internal` in `01-configmap.yaml` with managed Azure PaaS endpoints (Azure PostgreSQL, Azure Redis, Entra ID, Azure Blob WORM) and replace `02-secret.yaml` with Azure Key Vault CSI Driver / External Secrets.
