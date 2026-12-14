# HRMS Portal — Kubernetes & Infrastructure Operations Guide

This guide covers starting, stopping, scaling, monitoring, and managing container images for the **13 HRMS Portal Kubernetes workloads** (12 Spring Boot microservices + Angular frontend) alongside the **backing infrastructure** (`infra/docker-compose.yml`).

> **Related Files:** [k8s/kustomization.yaml](../k8s/kustomization.yaml), [k8s/01-configmap.yaml](../k8s/01-configmap.yaml), [k8s/README.md](../k8s/README.md), [infra/docker-compose.yml](../infra/docker-compose.yml), [docs/LOCAL_DEBUGGING_GUIDE.md](./LOCAL_DEBUGGING_GUIDE.md)

---

## 1. Start Everything (Infra + All 13 Kubernetes Services)

```powershell
# 1. Start backing infrastructure (Postgres :5433, Redis, Kafka, Keycloak, MinIO, Vault, Zipkin, OTel)
.\infra\start-infrastructure.bat

# 2. Ensure the Docker Desktop K8s node can reach the infra Docker network (safe if already connected)
docker network connect hrms-enterprise-infra_hrms-network desktop-control-plane

# 3. Deploy / start all 13 Kubernetes services
kubectl apply -k k8s/

# 4. Watch pods become 1/1 Ready
kubectl -n hrms-portal get pods -w
```

> **Note on PostgreSQL Port (`5433`):** `hrms-postgres` is exposed on host port **`5433`** (`5433:5432`) to avoid conflicts with any local PostgreSQL on `5432`. Container-to-container traffic inside Docker/Kubernetes continues using internal port `5432` via `hrms-enterprise-infra_hrms-network`.

---

## 2. Stop Everything (Kubernetes + Infra)

### Option A: Pause Pods (Fastest Restart — Keeps K8s Deployments & Volumes)

```powershell
# Stop all 13 K8s pods (scale to 0)
kubectl -n hrms-portal scale deployment --all --replicas=0

# Stop infra containers (keeps DB/MinIO/Kafka data)
docker compose -f infra/docker-compose.yml stop
```

**Resume later:**

```powershell
docker compose -f infra/docker-compose.yml start
kubectl -n hrms-portal scale deployment --all --replicas=1
```

### Option B: Full Teardown (Removes K8s Resources & Infra Containers, Keeps DB Volumes)

```powershell
# Remove all K8s resources in the hrms-portal namespace
kubectl delete -k k8s/

# Stop and remove infra containers (named volumes/data are preserved)
docker compose -f infra/docker-compose.yml down
```

---

## 3. Manage a Single Service in Kubernetes

Replace `<service-name>` with any deployment name (e.g., `api-gateway`, `user-iam-service`, `cache-management-service`, `employee-master-service`, `hrms-frontend`, etc.):

```powershell
# Stop a single service
kubectl -n hrms-portal scale deployment/<service-name> --replicas=0

# Start a single service
kubectl -n hrms-portal scale deployment/<service-name> --replicas=1

# Restart a service (rolling restart)
kubectl -n hrms-portal rollout restart deployment/<service-name>

# Update a service to a new image tag & watch rollout
kubectl -n hrms-portal set image deployment/<service-name> <service-name>=hrms-portal/<service-name>:<tag>
kubectl -n hrms-portal rollout status deployment/<service-name>

# Rollback a service to the previous image
kubectl -n hrms-portal rollout undo deployment/<service-name>
```

---

## 4. Status, Logs & Local Access

```powershell
# Check all pods and services
kubectl -n hrms-portal get pods,svc

# Stream logs for a service
kubectl -n hrms-portal logs -f deployment/<service-name>

# Port-forward Frontend (http://localhost:4200) and API Gateway (http://localhost:8080)
kubectl -n hrms-portal port-forward svc/hrms-frontend 4200:80
kubectl -n hrms-portal port-forward svc/hrms-api-gateway 8080:8080
```

---

## 5. Backing Infrastructure Endpoints (Local)

| Service | Host Port / URL | Credentials |
| :--- | :--- | :--- |
| PostgreSQL 16 (DBeaver) | `localhost:5433` | `hrms_admin` / `hrms_dev_password` (`postgresql://hrms_admin:hrms_dev_password@localhost:5433/postgres`) |
| Keycloak Admin Console | `http://localhost:8180/admin` | `admin` / `admin_dev_password` |
| HRMS Portal Realm Users | `hrms-enterprise` realm | `admin@hrms.local` (`ROLE_SUPER_ADMIN`), `employee@hrms.local` (`ROLE_EMPLOYEE`) |
| MinIO / RustFS Console | `http://localhost:9001` | `hrms_minio_admin` / `hrms_dev_minio_password` |
| HashiCorp Vault | `http://localhost:8200` | Token: `hrms-dev-root-token` |
| Zipkin | `http://localhost:9411` | — |
