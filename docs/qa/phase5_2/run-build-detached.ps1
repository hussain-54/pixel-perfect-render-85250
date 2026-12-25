# Phase 5.2 detached production build. Records the real child exit code.
# Never writes .output/server/index.mjs.
# Uses a relative runner path so spaces in the repo path cannot break Node.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$stdoutPath = Join-Path $outDir "build-detached-stdout.txt"
$stderrPath = Join-Path $outDir "build-detached-stderr.txt"
$exitPath = Join-Path $outDir "build-detached-exit.txt"
$metaPath = Join-Path $outDir "build-detached-meta.json"

$start = Get-Date
"PHASE52_DETACHED_START=$($start.ToString('o'))" | Set-Content -LiteralPath $exitPath

$node = (Get-Command node).Source
$proc = Start-Process -FilePath $node -ArgumentList @("docs\qa\phase5_2\run-production-build.mjs") -WorkingDirectory $repoRoot -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath -PassThru -WindowStyle Hidden
$null = $proc.Handle
"PHASE52_DETACHED_PID=$($proc.Id)" | Add-Content -LiteralPath $exitPath

$proc.WaitForExit()
$viteExit = $proc.ExitCode
"PHASE52_RUNNER_EXIT=$viteExit" | Add-Content -LiteralPath $exitPath

$index = Test-Path (Join-Path $repoRoot ".output\server\index.mjs")
$nitro = Test-Path (Join-Path $repoRoot ".output\nitro.json")
$bytes = 0
if ($index) { $bytes = (Get-Item (Join-Path $repoRoot ".output\server\index.mjs")).Length }

$meta = [ordered]@{
  startedAt = $start.ToString("o")
  endedAt = (Get-Date).ToString("o")
  runnerPid = $proc.Id
  runnerExit = $viteExit
  indexMjs = $index
  nitroJson = $nitro
  indexBytes = $bytes
}
$meta | ConvertTo-Json | Set-Content -LiteralPath $metaPath
"PHASE52_INDEX=$index BYTES=$bytes NITRO=$nitro" | Add-Content -LiteralPath $exitPath

if ($viteExit -ne 0 -or -not $index) { exit 1 }
exit 0
