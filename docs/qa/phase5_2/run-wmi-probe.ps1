$ErrorActionPreference = "Continue"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$out = Join-Path $repoRoot "docs\qa\phase5_2\wmi-probe.txt"
@(
  "PROBE_START=$(Get-Date -Format o)"
  "PWD=$(Get-Location)"
  "NPX=$((Get-Command npx.cmd -ErrorAction SilentlyContinue).Source)"
  "NODE=$((Get-Command node -ErrorAction SilentlyContinue).Source)"
) | Set-Content -LiteralPath $out
try {
  $npx = (Get-Command npx.cmd).Source
  $proc = Start-Process -FilePath $npx -ArgumentList @("playwright", "--version") -WorkingDirectory $repoRoot -RedirectStandardOutput (Join-Path $repoRoot "docs\qa\phase5_2\wmi-probe-stdout.txt") -RedirectStandardError (Join-Path $repoRoot "docs\qa\phase5_2\wmi-probe-stderr.txt") -PassThru -WindowStyle Hidden -Wait
  "VERSION_EXIT=$($proc.ExitCode)" | Add-Content -LiteralPath $out
} catch {
  "VERSION_ERROR=$($_.Exception.Message)" | Add-Content -LiteralPath $out
}
"PROBE_END=$(Get-Date -Format o)" | Add-Content -LiteralPath $out
