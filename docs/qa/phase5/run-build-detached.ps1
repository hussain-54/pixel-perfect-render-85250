# Detached Phase 5 production-build attempt. Never writes .output/server/index.mjs.
$ErrorActionPreference = "Continue"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot

$outDir = Join-Path $repoRoot "docs\qa\phase5"
$stdoutPath = Join-Path $outDir "build-detached-stdout.txt"
$stderrPath = Join-Path $outDir "build-detached-stderr.txt"
$exitPath = Join-Path $outDir "build-detached-exit.txt"

"START=$(Get-Date -Format o)" | Set-Content -Encoding utf8 $exitPath
$p = Start-Process -FilePath "node.exe" -ArgumentList @(".\scripts\phase47-build-harness.mjs") -WorkingDirectory $repoRoot -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath -PassThru -WindowStyle Hidden
"PID=$($p.Id)" | Add-Content -Encoding utf8 $exitPath
Wait-Process -Id $p.Id
$code = $p.ExitCode
Add-Content -Encoding utf8 $exitPath "EXIT=$code"
Add-Content -Encoding utf8 $exitPath "END=$(Get-Date -Format o)"
Add-Content -Encoding utf8 $exitPath "INDEX=$(Test-Path (Join-Path $repoRoot '.output\server\index.mjs'))"
exit $code
