$ErrorActionPreference = 'Stop'
$pidPath = Join-Path $PSScriptRoot '.env.collector.pid'
if (Test-Path $pidPath) {
    $worker = Get-CimInstance Win32_Process -Filter "ProcessId = $([int](Get-Content $pidPath))"
    if ($worker -and $worker.Name -eq 'node.exe' -and $worker.CommandLine.Contains((Join-Path $PSScriptRoot 'collector.mjs'))) {
        Stop-Process -Id $worker.ProcessId
    }
}
docker --context desktop-linux compose -f (Join-Path $PSScriptRoot 'compose.yaml') stop
