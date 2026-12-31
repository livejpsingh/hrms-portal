# Local story tracker: Plane Community on Podman

Plane is the recommended local tracker for the HRMS January 2027 stories. Its projects, work items, cycles, estimates, and views map well to the backlog in [`docs/jira-Jan2027`](../../docs/jira-Jan2027/). Plane Community is open source under AGPL-3.0. It is not a Jira API-compatible clone, so these Markdown stories remain the source to import/refine; this setup does not automatically synchronize them.

## Podman support boundary

Plane's official Community Edition install guide documents Docker Compose. Its official Podman Quadlet guide is for the Commercial Edition. This local setup uses Plane's Community Compose release files with the Podman Compose provider. Podman provides the Compose command through an external provider, so this is a local compatibility setup, not a Plane-vendor-supported Community + Podman deployment. See the [Plane Community install guide](https://developers.plane.so/self-hosting/methods/docker-compose) and [Podman Compose documentation](https://docs.podman.io/en/stable/markdown/podman-compose.1.html).

Use it for local synthetic planning data. Keep it off shared networks unless you configure authentication, TLS, firewall rules, backups, and updates for that environment.

## Prerequisites

- Podman Desktop with a running Linux Podman machine.
- A Compose provider available to `podman compose` (`docker-compose` or `podman-compose`).
- Internet access to the GitHub release API and release assets during first setup.
- Enough free memory and disk for Plane's app, database, Redis-compatible cache, message broker, and object storage containers. First startup downloads multiple images.

## Initialize the Community Compose files

From the repository root, run the PowerShell setup script. It reads the latest stable release tag from Plane's GitHub releases, downloads that release's official Community Compose file and environment template, records the exact image tag, sets local URLs/ports, and generates unique local secrets.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\infra\plane\setup.ps1
```

The process-scoped execution-policy option is useful on Windows when direct `.ps1` execution is blocked; it does not change the machine policy.

The script creates `infra/plane/.local/plane-app/docker-compose.yaml` and `plane.env`. Do not commit these files: `plane.env` contains generated instance secrets. The `.local` directory is Git-ignored. Review the downloaded Compose file and release before starting.

Keep the installer-generated secret values. Avoid putting HR personal, candidate, payroll, or production data in this local planning instance.

## Start and check

Run these commands in PowerShell from the repository root. This stack is isolated under the Compose project name `hrms-plane` and does not join the HRMS network.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\infra\plane\start.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\infra\plane\start.ps1 -Action ps
```

Open [Plane](http://localhost:3100) and complete the initial instance/workspace setup. Create an HRMS project and add story items from `docs/jira-Jan2027`; use the HRMS IDs in each title (for example, `HRMS-1001 — Enable SonarCloud & CodeQL Gates`).

## Logs, stop, and restart

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\infra\plane\start.ps1 -Action logs
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\infra\plane\start.ps1 -Action down
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\infra\plane\start.ps1
```

`down` keeps named data volumes. Do not add `-v` unless you intend to delete the Plane database and uploaded files. This guide does not automate backup or upgrades; before upgrading, follow Plane's version-specific Community upgrade instructions and take a recoverable backup of the database and uploads. Do not use the installer's Docker-based start/upgrade actions to manage this Podman stack.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `podman compose` cannot find a provider | Install/configure a Compose provider and confirm `podman compose version` works. |
| Port already allocated | Check `3100` and `31443`; choose unused `LISTEN_HTTP_PORT` / `LISTEN_HTTPS_PORT` values and keep `WEB_URL` / `CORS_ALLOWED_ORIGINS` aligned. |
| Services are running but page does not load | Run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\infra\plane\start.ps1 -Action logs`; allow the first startup time for database migrations and image pulls. |
| Login or callback URL mismatch | Confirm Plane's `WEB_URL` exactly matches the browser URL, then restart the project. |

