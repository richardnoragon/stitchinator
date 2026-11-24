$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
& docker info | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop and try again.' }
& docker compose version
if ($LASTEXITCODE -ne 0) { throw 'Docker Compose is required.' }
foreach ($line in Get-Content 'SHA256SUMS') {
    if ($line -notmatch '^([0-9a-f]{64})  (.+)$') { throw 'Invalid checksum manifest.' }
    $expected = $Matches[1]
    $file = $Matches[2]
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash.ToLowerInvariant() -ne $expected) {
        throw "Checksum mismatch: $file"
    }
}
& docker load --input stitchinator-image.tar.gz
if ($LASTEXITCODE -ne 0) { throw 'Could not load the image.' }
& docker compose -f compose.yaml up -d --no-build --pull never
if ($LASTEXITCODE -ne 0) { throw 'Could not start Stitchinator.' }
$port = if ($env:STITCHINATOR_PORT) { $env:STITCHINATOR_PORT } else { '8080' }
Write-Host "Stitchinator: http://127.0.0.1:$port"
