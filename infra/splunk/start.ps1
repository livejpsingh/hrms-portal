param([switch]$AcceptSplunkTerms)
$ErrorActionPreference = 'Stop'
if (!$AcceptSplunkTerms) {
    throw 'Review the Splunk license and https://www.splunk.com/en_us/legal/splunk-general-terms.html before starting with -AcceptSplunkTerms.'
}
Push-Location $PSScriptRoot
try {
    node init.mjs
    if ($LASTEXITCODE) { throw 'Could not initialize Splunk settings.' }
    docker --context desktop-linux compose up -d
    if ($LASTEXITCODE) { throw 'Splunk container failed to start.' }
    $ready = $false
    for ($i=0; $i -lt 100; $i++) {
        try {
            $health = Invoke-RestMethod -Uri 'http://127.0.0.1:18088/services/collector/health' -TimeoutSec 3
            if ($health.code -eq 17) { $ready = $true; break }
        } catch { }
        Start-Sleep -Seconds 5
    }
    if (!$ready) { throw 'HEC not ready. Inspect docker logs hrms-splunk.' }
    docker --context desktop-linux cp manage.py hrms-splunk:/tmp/hrms-manage.py
    if ($LASTEXITCODE) { throw 'Dashboard helper copy failed.' }
    Get-Content dashboard.xml -Raw | docker --context desktop-linux exec -i hrms-splunk python3 /tmp/hrms-manage.py install
    if ($LASTEXITCODE) { throw 'Dashboard installation failed.' }
    $pidPath = Join-Path $PSScriptRoot '.env.collector.pid'
    if (Test-Path $pidPath) {
        $existing = Get-CimInstance Win32_Process -Filter "ProcessId = $([int](Get-Content $pidPath))"
        if ($existing -and $existing.CommandLine.Contains((Join-Path $PSScriptRoot 'collector.mjs'))) {
            Write-Host 'Collector already running.'
            return
        }
    }
    $worker = Start-Process node -ArgumentList ('"' + (Join-Path $PSScriptRoot 'collector.mjs') + '"') -WindowStyle Hidden -PassThru -RedirectStandardOutput 'collector.log' -RedirectStandardError 'collector-error.log'
    Set-Content $pidPath $worker.Id
    Write-Host 'Splunk Web: http://127.0.0.1:8000  |  Collector status: infra/splunk/collector.log'
} finally {
    Pop-Location
}
