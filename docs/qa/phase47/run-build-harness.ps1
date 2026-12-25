# Owner-controlled Phase 4.7 production build harness.
# Run from a local PowerShell window that stays open until completion.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
Write-Output "PHASE47_OWNER_START=$(Get-Date -Format o)"
node .\scripts\phase47-build-harness.mjs
Write-Output "PHASE47_HARNESS_EXIT=$LASTEXITCODE"
Write-Output "PHASE47_OWNER_END=$(Get-Date -Format o)"
Write-Output "INDEX=$(Test-Path .\.output\server\index.mjs)"
