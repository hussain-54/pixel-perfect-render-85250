$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
$stdout = Join-Path $outDir "playwright-full-resume-stdout.txt"
$stderr = Join-Path $outDir "playwright-full-resume-stderr.txt"
$exitFile = Join-Path $outDir "playwright-full-resume-exit.txt"
$heartbeat = Join-Path $outDir "playwright-full-resume-heartbeat.txt"
$jsonPath = Join-Path $outDir "playwright-chromium.json"
$htmlDir = Join-Path $outDir "playwright-report"
$env:PLAYWRIGHT_USE_SYSTEM_CHROME = "1"
$env:PLAYWRIGHT_BASE_URL = "http://127.0.0.1:3000"
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = $jsonPath
$env:PLAYWRIGHT_HTML_OUTPUT_DIR = $htmlDir
"PHASE52_PW_FULL_RESUME_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitFile
$npx = (Get-Command npx.cmd).Source
$proc = Start-Process -FilePath $npx -ArgumentList @(
  "playwright", "test", "--project=chromium", "--reporter=line,html,json"
) -WorkingDirectory $repoRoot -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru -WindowStyle Hidden
$null = $proc.Handle
"PHASE52_PW_FULL_RESUME_PID=$($proc.Id)" | Add-Content -LiteralPath $exitFile
while (-not $proc.HasExited) {
  "PHASE52_PW_FULL_RESUME_HEARTBEAT=$(Get-Date -Format o) PID=$($proc.Id)" | Set-Content -LiteralPath $heartbeat
  Start-Sleep -Seconds 15
  $proc.Refresh()
}
$proc.WaitForExit()
$proc.Refresh()
"PHASE52_PW_FULL_RESUME_EXIT=$($proc.ExitCode)" | Add-Content -LiteralPath $exitFile
"PHASE52_PW_FULL_RESUME_END=$(Get-Date -Format o)" | Add-Content -LiteralPath $exitFile
"PHASE52_PW_FULL_RESUME_JSON=$(Test-Path $jsonPath)" | Add-Content -LiteralPath $exitFile
exit $proc.ExitCode
