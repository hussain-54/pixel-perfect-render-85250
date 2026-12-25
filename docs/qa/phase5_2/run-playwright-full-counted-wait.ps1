$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
$stdout = Join-Path $outDir "playwright-full-counted-stdout.txt"
$stderr = Join-Path $outDir "playwright-full-counted-stderr.txt"
$exitFile = Join-Path $outDir "playwright-full-counted-exit.txt"
$jsonPath = Join-Path $outDir "playwright-chromium.json"
$env:PLAYWRIGHT_USE_SYSTEM_CHROME = "1"
$env:PLAYWRIGHT_BASE_URL = "http://127.0.0.1:3000"
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = $jsonPath
$env:PLAYWRIGHT_HTML_OUTPUT_DIR = Join-Path $outDir "playwright-report"
"PHASE52_PW_FULL_COUNTED_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitFile
try {
  $npx = (Get-Command npx.cmd).Source
  "PHASE52_PW_FULL_COUNTED_NPX=$npx" | Add-Content -LiteralPath $exitFile
  $proc = Start-Process -FilePath $npx -ArgumentList @(
    "playwright", "test", "--project=chromium"
  ) -WorkingDirectory $repoRoot -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru -WindowStyle Hidden
  $null = $proc.Handle
  "PHASE52_PW_FULL_COUNTED_PID=$($proc.Id)" | Add-Content -LiteralPath $exitFile
  Start-Sleep -Seconds 3
  $proc.Refresh()
  "PHASE52_PW_FULL_COUNTED_AFTER3_EXITED=$($proc.HasExited) CODE=$($proc.ExitCode)" | Add-Content -LiteralPath $exitFile
  $proc.WaitForExit()
  $proc.Refresh()
  "PHASE52_PW_FULL_COUNTED_EXIT=$($proc.ExitCode)" | Add-Content -LiteralPath $exitFile
  "PHASE52_PW_FULL_COUNTED_END=$(Get-Date -Format o)" | Add-Content -LiteralPath $exitFile
  "PHASE52_PW_FULL_COUNTED_JSON=$(Test-Path $jsonPath)" | Add-Content -LiteralPath $exitFile
  exit $proc.ExitCode
} catch {
  "PHASE52_PW_FULL_COUNTED_ERROR=$($_.Exception.Message)" | Add-Content -LiteralPath $exitFile
  exit 1
}
