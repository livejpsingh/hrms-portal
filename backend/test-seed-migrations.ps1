# Exercise the initial SQL on a disposable PostgreSQL 16 server, never the HRMS database.
$ErrorActionPreference = 'Stop'
$expected = @{
    audit_logs = 3
    bgv_case = 3
    bgv_report_item = 9
    cache_policy = 3
    employees = 7
    offboarding_case = 2
    project_allocations = 7
    notification_record = 4
    legal_document = 3
    employer_entities = 3
    payroll_records = 9
    candidate_application = 3
    job_requisition = 2
    pre_onboarding_risk_audit = 3
    leave_request = 0
    timesheet_entry = 4
    user_profile = 6
}
$OutputEncoding = [Text.UTF8Encoding]::new($false)
$name = "hrms-seed-test-$([guid]::NewGuid().ToString('N'))"
podman run --rm -d --name $name --network none -e POSTGRES_HOST_AUTH_METHOD=trust docker.io/library/postgres:16-alpine
if ($LASTEXITCODE) { throw 'Cannot start test database' }
try {
    $deadline = (Get-Date).AddSeconds(60)
    do {
        Start-Sleep -Seconds 1
        podman exec $name pg_isready -h 127.0.0.1 -U postgres | Out-Null
        if ((Get-Date) -gt $deadline) { throw 'Test database timeout' }
    } while ($LASTEXITCODE)

    $services = Get-ChildItem $PSScriptRoot -Directory -Filter '*-service'
    $sql = foreach ($service in $services) {
        $dir = Join-Path $service.FullName 'src/main/resources/db/migration'
        $schema = Get-Content "$dir/V1__create_schema.sql" -Raw -Encoding UTF8
        $seed = Get-Content "$dir/V2__seed_initial_data.sql" -Raw -Encoding UTF8
        'BEGIN;'
        $schema
        $tables = [regex]::Matches($schema, 'CREATE TABLE (\w+)')
        foreach ($pass in 1,2) {
            $seed
            foreach ($match in $tables) {
                $table = $match.Groups[1].Value
                if (!$expected.ContainsKey($table)) { throw "Missing expected count for $table" }
                $count = $expected[$table]
                "DO `$`$ BEGIN IF (SELECT count(*) FROM $table) <> $count THEN RAISE EXCEPTION '$table pass $pass expected $count'; END IF; END `$`$;"
            }
        }
        foreach ($match in $tables) { $expected.Remove($match.Groups[1].Value) }
        'ROLLBACK;'
    }
    if ($expected.Count) { throw "Missing tables: $($expected.Keys -join ', ')" }
    $sql | podman exec -i $name psql -Xq -U postgres -v ON_ERROR_STOP=1
    if ($LASTEXITCODE) { throw 'Seed migration check failed' }
    Write-Host "Verified new and repeated seed SQL for $($services.Count) services."
} finally {
    podman stop $name | Out-Null
}
