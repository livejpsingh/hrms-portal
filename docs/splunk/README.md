# Debug HRMS services with Splunk

**Last Updated:** 2026-12-29

Use this guide to find the service that logged a failure, follow a request across instances and check the effect of a fix. For static analysis and test coverage, see the [SonarQube guide](../sonarqube/README.md).

## Start a local session

Run PowerShell from the repository root. Use Podman Desktop with Linux containers, Node.js 22 or later and kubectl. Start the [HRMS infrastructure and services](../../README.md#local-podman-startup) you want to debug. Use synthetic records because indexed logs persist across restarts.

Check which workloads the collector can see.

```powershell
podman ps --filter "label=com.docker.compose.project=hrms-enterprise-infra"
kubectl --context kind-hrms -n hrms-portal get pods -l app --field-selector=status.phase=Running
```

The first command covers Podman Compose services. The second covers Kubernetes pods. An application running directly in your IDE is outside both sources.

Review the [Splunk license instructions](https://github.com/splunk/docker-splunk/blob/develop/docs/ADVANCED.md) and [General Terms](https://www.splunk.com/en_us/legal/splunk-general-terms.html). Run the following only if you accept them.

```powershell
.\infra\splunk\start.ps1 -AcceptSplunkTerms
Invoke-RestMethod http://127.0.0.1:18088/services/collector/health
```

Open [HRMS service logs](http://127.0.0.1:8000/en-US/app/search/hrms_service_logs). Sign in as `admin`. Copy the local password with the command below, paste it into the login form and clear the clipboard afterward.

```powershell
(Get-Content -Raw infra/splunk/.env.defaults.json | ConvertFrom-Json).splunk.password | Set-Clipboard
```

## Investigate a failed request

1. Select the service, runtime and last 15 minutes on the dashboard. Reproduce the issue once and note the time. Allow about 30 seconds for collection.
2. Run the following in [Search & Reporting](http://127.0.0.1:8000/en-US/app/search/search). Replace the service name with the one you are investigating.

```spl
index=main source="hrms:*" kind=log service="employee-master-service" earliest=-15m
| sort 0 _time
| table _time runtime instance level traceId message
```

3. If the application logged a trace ID, substitute it below. Search across services to find the first error and see which callers reported it afterward.

```spl
index=main source="hrms:*" kind=log traceId="replace-with-trace-id" earliest=-15m
| sort 0 _time
| table _time service runtime instance level message
```

4. If the trace ID is missing, narrow the time range around the failure and compare messages by instance. Stack traces span multiple events. Include surrounding lines when reading an exception.
5. Rebuild and restart the changed service, repeat the request and check the response as well as the new log entries. A quiet service can appear in inventory without emitting any request logs.

## Diagnose missing events

```powershell
podman compose -f infra/splunk/compose.yaml ps
Get-Content infra/splunk/collector.log -Tail 10
Get-Content infra/splunk/collector-error.log -Tail 10
podman exec hrms-splunk python3 /tmp/hrms-manage.py verify
```

| Symptom | Next check |
| --- | --- |
| Web UI works but ingestion fails | Check the HTTP Event Collector health endpoint on port 18088. Rerun the start script after Podman Desktop or Windows restarts. |
| Service missing from inventory | Repeat the discovery commands above. Check the Compose project, pod label and namespace. Inventory refreshes about every five minutes. |
| Inventory present but no messages | Compare the service's container logs with the selected dashboard time range. The collector reads up to 1,000 recent lines per container per poll. |
| Older entries missing | The initial read covers up to 15 minutes for Podman and four hours for Kubernetes. Rotation and bursts can leave gaps. |

## Change the collector or dashboard

The host process in [collector.mjs](../../infra/splunk/collector.mjs) reads container output and sends events to Splunk over loopback. When changing event fields, update the [dashboard searches](../../infra/splunk/dashboard.xml) and run the tests.

```powershell
node --test infra/splunk/collector.test.mjs infra/splunk/init.test.mjs
```

Stop and restart to reload changes. Startup reinstalls the dashboard, so save personal edits under a different name. Stop the collector and Splunk together when finished.

```powershell
.\infra\splunk\stop.ps1
```

Keep the ignored settings and checkpoints with the Podman volumes. Avoid logging employee data, credentials or tokens. Review and redact any excerpts before sharing them in an issue.
