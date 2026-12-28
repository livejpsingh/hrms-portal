# HRMS Portal | Local Podman validation guide

**Environment** — Local MVP on Windows with Podman and WSL2  
**Last verified** — 15 December 2026  
**Audience** — Developers and manual testers

Open [HRMS Portal](http://localhost:4200/login) on the Windows computer running the stack. The links on this page use localhost and point to the reader’s own computer. Use the hostname localhost throughout sign-in so the address matches the registered Keycloak redirect.

## Sign in as an employee

| Field | Value |
|---|---|
| Portal | [http://localhost:4200/login](http://localhost:4200/login) |
| Sign-in option | **Sign in with SSO** |
| Username | `validation@hrms.local` |
| Password | Use the password shared privately with the environment owner. Other testers should request it directly from the owner. |
| Assigned role | `ROLE_EMPLOYEE` |
| Keycloak realm | `hrms-enterprise` |

1. Open the portal in a private browser window to avoid reusing an existing SSO session.
2. Select **Sign in with SSO**. Confirm that the browser opens Keycloak on `localhost:8180`.
3. Enter the employee credentials and sign in.
4. Confirm that the browser returns to `localhost:4200` and displays the employee dashboard.

Use this account for employee testing. Administrative testing requires a separate authorized account. Keep passwords, tokens and session cookies out of Confluence and test evidence.

## Service directory

| Service | Local URL | What to check |
|---|---|---|
| Angular frontend | [Portal login](http://localhost:4200/login) | The login page loads and offers SSO. |
| Spring Cloud Gateway | [Gateway health](http://localhost:8181/actuator/health) | The response reports `UP`. |
| Keycloak | [Realm discovery](http://localhost:8180/realms/hrms-enterprise/.well-known/openid-configuration) · [Admin console](http://localhost:8180/admin) | The issuer ends in `/realms/hrms-enterprise`. |
| RustFS | [Storage console](http://localhost:9001) | Inspect the HRMS object storage buckets with authorized access. |
| Vault | [Vault UI](http://localhost:8200) | Check local secret storage availability. |
| Zipkin | [Trace search](http://localhost:9411) | Look for recent service traces after exercising the portal. |
| SonarQube | [Dashboard](http://localhost:9002) · [System status](http://localhost:9002/api/system/status) | The status endpoint reports `UP`. |

The employee login applies to the portal. Infrastructure consoles use their own access controls.

## Verified baseline

The last check found **35 running Podman containers**. The count includes 12 backend services, 12 Dapr sidecars, eight infrastructure services, one Nginx frontend and two SonarQube containers. The bucket initialization job exits after setup. Stopping optional SonarQube services reduces the expected count to 33.

| Check | Observed result |
|---|---|
| Angular production build and Nginx serving | Build succeeded. The login route returned HTTP 200. |
| Gateway and Dapr | Gateway reported `UP`. All 12 sidecar health checks passed. |
| Unauthenticated profile request | The frontend proxy returned HTTP 401 for `/api/v1/iam/me`. |
| Keycloak SSO | Authorization code exchange with PKCE returned HTTP 200. |
| Authenticated profile request | The proxy returned HTTP 200 with `ROLE_EMPLOYEE` and the employee dashboard assignment. |

These checks used HTTP requests. Browser rendering and business workflows remain open for manual validation.

## Manual test checklist

Record **Pass**, **Fail** or **Blocked** in the result column. Include the browser, test time and issue link for any failure.

| ID | Action | Expected result | Result |
|---|---|---|---|
| HRMS-01 | Open the login page in a private window. | The page renders with the SSO button and no asset errors. | Pending |
| HRMS-02 | Complete SSO with the employee account. | The browser returns to the employee dashboard without a redirect loop. | Pending |
| HRMS-03 | Open the profile and inspect the browser Network panel. | The account email matches the login and `/api/v1/iam/me` returns 200. | Pending |
| HRMS-04 | Refresh the dashboard. | The page reloads without a 404 and the session remains usable. | Pending |
| HRMS-05 | Review employee navigation. | Employee features are accessible and privileged admin actions are unavailable. | Pending |
| HRMS-06 | Sign out and reopen the dashboard URL. | The portal requires authentication before showing protected content. | Pending |

## Start and troubleshoot

Run the following commands in PowerShell from the repository root on the migrated machine. If the portal is already available, proceed directly to sign-in.

```powershell
podman machine list
# Run only if the machine is stopped
podman machine start

# Start infrastructure, backend services, sidecars and frontend using existing images
.\backend\start-all.bat

# Inspect the application stack, including completed jobs
.\infra\start-infrastructure.bat --profile apps ps -a
```

| Symptom | Next check |
|---|---|
| Portal unavailable | Check the frontend container and make sure a separate Angular development server is not using port 4200. |
| Blank page or missing assets | Check the frontend logs. Rebuild the image if its assets are stale or missing. |
| SSO redirect fails | Open the realm discovery link and retry with `http://localhost:4200/login` in a private window. |
| Profile request fails after login | Check gateway health and inspect the frontend, gateway and IAM logs. A 401 before login is expected. |

**Rebuild the frontend only after source changes or when the compiled files are missing.**

```powershell
.\frontend\build-podman.bat
.\infra\start-infrastructure.bat --profile apps up -d --no-build --no-deps --force-recreate frontend
```

**Inspect recent logs** and redact sensitive values before sharing them.

```powershell
.\infra\start-infrastructure.bat --profile apps logs --tail 50 frontend api-gateway api-gateway-dapr user-iam-service
```
