# Review HRMS changes with SonarQube

**Last Updated:** 2026-12-29

Run a local scan before opening a pull request to inspect Java and Angular findings, duplication and test coverage. For runtime errors, use the [Splunk guide](../splunk/README.md).

## Start the server

Use PowerShell from the repository root and Podman Desktop with Linux containers. For a fresh build, install JDK 25, Maven, Node.js, npm and Chrome. The scanner runs in Podman.

```powershell
.\infra\sonarqube\setup.ps1
podman compose -f infra/sonarqube/compose.yaml -f infra/sonarqube/compose.podman.yaml ps
Invoke-RestMethod http://127.0.0.1:9002/api/system/status
```

Wait for status `UP`. The [setup script](../../infra/sonarqube/setup.ps1) starts a dedicated PostgreSQL database and SonarQube Community, initializes the `hrms-portal` project and creates a project analysis token. Port 9002 keeps the dashboard separate from MinIO on port 9000.

Open the [HRMS dashboard](http://127.0.0.1:9002/dashboard?id=hrms-portal) and sign in as `admin`. Copy the generated password, paste it into the login form and clear the clipboard afterward.

```powershell
Get-Content infra/sonarqube/.local/admin-password | Set-Clipboard
```

The scanner reads its token from `infra/sonarqube/.local/token`. Keep that directory and `infra/sonarqube/.env` private. Restore the matching credentials if you restore the database volumes.

## Prepare current test results

Run these commands after changing source code, tests or branches. Resolve any failed build or test before scanning. A scan can otherwise use stale or incomplete reports.

### Java services and shared modules

```powershell
java -version
mvn -version
mvn -f backend/pom.xml clean test dependency:copy-dependencies
Get-ChildItem backend/*/target/site/jacoco/jacoco.xml | Select-Object FullName, LastWriteTime
```

Check that Maven reports Java 25. The [parent POM](../../backend/pom.xml) generates JaCoCo XML during the test phase. The dependency goal copies JARs into each module's target directory so the scanner can resolve imported types.

### Angular application

```powershell
Push-Location frontend
try {
    npm install --no-audit --no-fund
    if ($LASTEXITCODE) { throw 'Dependency installation failed' }
    npx ng test --watch=false --browsers=ChromeHeadless --code-coverage --karma-config=karma.sonar.cjs
    if ($LASTEXITCODE) { throw 'Angular tests failed' }
    Get-Item coverage/hrms-portal-ui/lcov.info | Select-Object FullName, Length, LastWriteTime
} finally {
    Pop-Location
}
```

The [Karma configuration](../../frontend/karma.sonar.cjs) writes a single LCOV file. Check that it is nonempty and has the current run's timestamp.

## Scan and review

```powershell
.\infra\sonarqube\scan.ps1
```

The [scanner script](../../infra/sonarqube/scan.ps1) runs a disposable container with read-only source mounts. It reuses the reports above. The [project settings](../../sonar-project.properties) classify Java test directories and Angular spec files separately from production code. Git blame is disabled. Each scan updates the same local project, including when you switch Git branches.

1. Look for the JaCoCo import count, the LCOV path and a successful upload in the console. Allow time for server processing, then check the dashboard's analysis timestamp.
2. Open **Issues** and filter by changed file. Read the rule explanation and inspect the reported code path. For a bug, add a test that reproduces the behavior before fixing it.
3. In **Measures**, inspect coverage and duplication by file. For uncovered conditions, test both outcomes where applicable. Regenerate the affected reports and rescan.
4. Before submitting a PR, run the backend verification used by [CI](../../.github/workflows/ci.yml).

```powershell
mvn -f backend/pom.xml verify
```

The local SonarQube quality gate and Maven's JaCoCo check apply separate rules. A passing dashboard alone does not establish that CI will pass.

## Troubleshoot and stop

| Symptom | Next check |
| --- | --- |
| Server stays in startup | Run `podman compose -f infra/sonarqube/compose.yaml -f infra/sonarqube/compose.podman.yaml logs --tail 80 db sonarqube`. Check database readiness and port 9002. |
| Missing Java binaries or unresolved imports | Rebuild from the parent POM. Check for module directories under `target/classes`, `target/test-classes` and JARs in `target/dependency`. |
| Coverage missing or unexpectedly low | Compare report timestamps with the last source change. Verify both import paths in the scanner output and rerun the affected suite. |
| Scanner authorization fails | Confirm the local token belongs to this server and project. If revoked, generate a replacement project analysis token in the UI and replace the ignored token file locally. |
| Successful upload but old results | Check the project's background tasks for pending work or processing errors. |

Stop the stack while preserving the database and analysis history.

```powershell
podman compose -f infra/sonarqube/compose.yaml -f infra/sonarqube/compose.podman.yaml down
```

Run setup again to restart. Avoid adding `-v` unless you intend to delete the stored data.
