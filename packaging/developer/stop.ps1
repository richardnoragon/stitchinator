$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
& docker compose -f compose.yaml down
if ($LASTEXITCODE -ne 0) { throw 'Could not stop Stitchinator.' }
Write-Host 'Stopped. Project and backup volumes have been retained.'
