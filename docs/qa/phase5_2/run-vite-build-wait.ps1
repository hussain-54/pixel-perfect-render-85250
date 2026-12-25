# Wait for a real Vite production build exit. Never writes index.mjs.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$stdoutPath = Join-Path $outDir "build-wait-stdout.txt"
$stderrPath = Join-Path $outDir "build-wait-stderr.txt"
$exitPath = Join-Path $outDir "build-wait-exit.txt"
$hbPath = Join-Path $outDir "build-wait-heartbeat.txt"
$node = (Get-Command node).Source
$viteJs = Join-Path $repoRoot "node_modules\vite\bin\vite.js"

"PHASE52_WAIT_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitPath
$proc = Start-Process -FilePath $node -ArgumentList @("`"$viteJs`"", "build") -WorkingDirectory $repoRoot -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath -PassThru -WindowStyle Hidden
$null = $proc.Handle
"PHASE52_WAIT_PID=$($proc.Id)" | Add-Content -LiteralPath $exitPath

while (-not $proc.HasExited) {
  $proc.Refresh()
  $jpegPath = Join-Path $repoRoot ".output\public\assets\dest-france-CQnTI-2r.jpg"
  $jpegTime = ""
  if (Test-Path $jpegPath) { $jpegTime = (Get-Item $jpegPath).LastWriteTime.ToString("o") }
  $line = "HB=$(Get-Date -Format o) PID=$($proc.Id) EXITED=$($proc.HasExited) WS_MB=$([math]::Round($proc.WorkingSet64/1MB)) CPU=$($proc.CPU) INDEX=$(Test-Path (Join-Path $repoRoot '.output\server\index.mjs')) JPEG=$jpegTime"
  $line | Set-Content -LiteralPath $hbPath
  Add-Content -LiteralPath $exitPath -Value $line
  Start-Sleep -Seconds 5
}

$code = $proc.ExitCode
"PHASE52_WAIT_VITE_EXIT=$code" | Add-Content -LiteralPath $exitPath
"PHASE52_WAIT_END=$(Get-Date -Format o)" | Add-Content -LiteralPath $exitPath
$index = Test-Path (Join-Path $repoRoot ".output\server\index.mjs")
"PHASE52_WAIT_INDEX=$index" | Add-Content -LiteralPath $exitPath
if ($code -eq 0) {
  & $node (Join-Path $repoRoot "scripts\assert-production-build.mjs")
  "PHASE52_WAIT_ASSERT_EXIT=$LASTEXITCODE" | Add-Content -LiteralPath $exitPath
} else {
  "PHASE52_WAIT_ASSERT_EXIT=skipped" | Add-Content -LiteralPath $exitPath
}
if (-not $index) { exit 1 }
exit 0
