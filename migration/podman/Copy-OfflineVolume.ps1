param(
    [Parameter(Mandatory)][ValidatePattern('^hrms-[a-z0-9-]+$')][string]$Container,
    [Parameter(Mandatory)][ValidatePattern('^/[a-zA-Z0-9_/-]+$')][string]$Source,
    [Parameter(Mandatory)][ValidatePattern('^hrms-[a-z0-9_-]+$')][string]$Volume,
    [string]$SourceCli = "podman.exe"
)
$ErrorActionPreference = 'Stop'
$sourceExe = (Get-Command $SourceCli -CommandType Application -ErrorAction Stop).Source
$state = & $sourceExe inspect --format '{{.State.Status}}' $Container
if ($LASTEXITCODE -or $state -ne 'exited') { throw "Stop $Container before copying" }
# Never overwrite a previous restore. Keep bytes out of PowerShell text pipelines.
podman volume create $Volume
if ($LASTEXITCODE) { throw "Cannot create new volume $Volume" }
$reader = New-Object System.Diagnostics.Process
$reader.StartInfo.FileName = $sourceExe
$reader.StartInfo.Arguments = "cp -a ${Container}:$Source/. -"
$reader.StartInfo.UseShellExecute = $false
$reader.StartInfo.RedirectStandardOutput = $true
$writer = New-Object System.Diagnostics.Process
$writer.StartInfo.FileName = (Get-Command podman.exe).Source
$writer.StartInfo.Arguments = "run --rm -i --pull never -v ${Volume}:/restore docker.io/library/redis:7-alpine sh -c `"cd /restore && tar xpf -`""
$writer.StartInfo.UseShellExecute = $false
$writer.StartInfo.RedirectStandardInput = $true
try {
    [void]$writer.Start()
    [void]$reader.Start()
    $reader.StandardOutput.BaseStream.CopyTo($writer.StandardInput.BaseStream)
    $writer.StandardInput.Close()
    $reader.WaitForExit()
    $writer.WaitForExit()
    if ($reader.ExitCode -or $writer.ExitCode) { throw "Incomplete copy of $Volume" }
    podman run --rm --pull never -v "${Volume}:/restore:ro" docker.io/library/redis:7-alpine du -sh /restore
    if ($LASTEXITCODE) { throw "Cannot read $Volume" }
} finally {
    $reader.Dispose()
    $writer.Dispose()
}
