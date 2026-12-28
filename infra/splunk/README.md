# Local HRMS logs in Splunk

Open [HRMS service logs](http://127.0.0.1:8000/en-US/app/search/hrms_service_logs). Sign in as `admin`. From the repository root, copy the generated password to the Windows clipboard without printing it.

```powershell
(Get-Content -Raw infra/splunk/.env.defaults.json | ConvertFrom-Json).splunk.password | Set-Clipboard
```

Choose **Service** (for example, `payroll-statutory-service`), **Runtime** and a time range. The dashboard shows log volume, instance counts, errors and recent messages. Quiet services can have inventory entries and zero messages. Inventory means the collector discovered a running container. It does not prove application health.

## Start and stop

Use Podman Desktop on Windows with Linux containers, PowerShell, Node 22+ and kubectl. Start the normal infrastructure and any desired workloads first. Splunk is an independent Compose project so starting PostgreSQL or the API gateway never implicitly accepts a license. Read [Splunk's container license instructions](https://github.com/splunk/docker-splunk/blob/develop/docs/ADVANCED.md) and [Splunk General Terms](https://www.splunk.com/en_us/legal/splunk-general-terms.html). Only run the start command if you accept them.

```powershell
.\infra\splunk\start.ps1 -AcceptSplunkTerms
```

The script creates local settings once, starts Splunk, waits for its HTTP Event Collector (HEC), installs the admin dashboard, and starts a hidden Node collector. Run it again after Windows login or Podman Desktop restart to ensure the host collector is running. It updates the dashboard from `dashboard.xml`. Save personal edits under a different dashboard name.

```powershell
Get-Content infra/splunk/collector.log -Tail 5
Get-Content infra/splunk/collector-error.log -Tail 5
Invoke-RestMethod http://127.0.0.1:18088/services/collector/health
podman exec hrms-splunk python3 /tmp/hrms-manage.py verify
```

The verification command lists runtime, service, log line count and inventory count over four hours. The collector polls about every 30 seconds, and inventory is refreshed every five minutes. For a quick test, open the local HRMS frontend and refresh the dashboard after one collection cycle. To stop both the collector and Splunk while retaining indexed data, run:

```powershell
.\infra\splunk\stop.ps1
```

## Searches

Paste one query into [Search & Reporting](http://127.0.0.1:8000/en-US/app/search/search). Change the service name to any value from the dashboard.

```spl
index=main source="hrms:*" kind=log service="employee-master-service" earliest=-4h
| table _time level message instance traceId
```

```spl
index=main source="hrms:*" kind=log earliest=-4h (level=ERROR OR level=FATAL OR message="*Exception*")
| stats count latest(message) as latest_error by service runtime
| sort -count
```

```spl
index=main source="hrms:podman:*" kind=log service=postgres earliest=-1h
| table _time message
```

```spl
index=main source="hrms:*" kind=log traceId="replace-with-trace-id" earliest=-4h
| sort _time
| table _time service level message
```

A trace ID is available only when the application includes it in the text. The collector does not change Spring logging levels, enable HTTP request logging, or read database audit tables. Existing OpenTelemetry traces and metrics continue independently.

## Boundaries

- Podman source is the active connection, Compose project `hrms-enterprise-infra`. Kubernetes source is kind-hrms by default (override with HRMS_KUBE_CONTEXT), namespace `hrms-portal`, running pods with an `app` label. New matching containers are discovered automatically. No Podman socket or kubeconfig is mounted in Splunk.
- The first read covers up to four hours for Kubernetes and 15 minutes for Podman. Each poll reads at most 1,000 recent lines per container, capped at 6,000 characters per line. Checkpoints are local. Bursts, rotation, restarts and identical timestamps can cause gaps or duplicates. Each stack trace line is a separate event.
- This is for local development with synthetic records. Splunk Web and HTTP ingestion use loopback bindings. Credentials, checkpoints and collector logs are Git-ignored. Keep the settings file private and retain it with the Podman volumes. Redaction is best effort. Avoid logging sensitive HR data. Indexed data persists in Podman volumes until expired or removed.
- Run `node --test infra/splunk/collector.test.mjs infra/splunk/init.test.mjs` for the collector tests. Default application startup is unchanged.
