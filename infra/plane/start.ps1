param(
    [ValidateSet('up', 'down', 'ps', 'logs')]
    [string]$Action = 'up'
)

$ErrorActionPreference = 'Stop'
$installDir = Join-Path $PSScriptRoot '.local\plane-app'
$composePath = Join-Path $installDir 'docker-compose.yaml'
$envPath = Join-Path $installDir 'plane.env'
if (!(Test-Path -LiteralPath $composePath) -or !(Test-Path -LiteralPath $envPath)) {
    throw 'Plane is not initialized. Run .\infra\plane\setup.ps1 first.'
}

$arguments = @('compose', '--env-file', $envPath, '-f', $composePath, '--project-name', 'hrms-plane')
switch ($Action) {
    'up'   { $arguments += @('up', '-d') }
    'down' { $arguments += 'down' }
    'ps'   { $arguments += 'ps' }
    'logs' { $arguments += @('logs', '--tail', '100') }
}

& podman @arguments
if ($LASTEXITCODE) { throw "Plane Compose command failed ($Action)." }
if ($Action -eq 'up') { Write-Host 'Plane is starting at http://localhost:3100' }
