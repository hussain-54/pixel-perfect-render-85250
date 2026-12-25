# Run Chromium Playwright against Mode A and record the real exit.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$stdoutPath = Join-Path $outDir "playwright-stdout.txt"
$stderrPath = Join-Path $outDir "playwright-stderr.txt"
$exitPath = Join-Path $outDir "playwright-exit.txt"
$jsonPath = Join-Path $outDir "playwright-chromium.json"

$env:PLAYWRIGHT_USE_SYSTEM_CHROME = "1"
$env:PLAYWRIGHT_BASE_URL = "http://127.0.0.1:3000"
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = $jsonPath
$env:PLAYWRIGHT_HTML_OUTPUT_DIR = Join-Path $outDir "playwright-report"

"PHASE52_PW_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitPath
$npx = (Get-Command npx.cmd).Source
$proc = Start-Process -FilePath $npx -ArgumentList @("playwright", "test", "--project=chromium") -WorkingDirectory $repoRoot -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath -PassThru -WindowStyle Hidden
$null = $proc.Handle
"PHASE52_PW_PID=$($proc.Id)" | Add-Content -LiteralPath $exitPath
$proc.WaitForExit()
"PHASE52_PW_EXIT=$($proc.ExitCode)" | Add-Content -LiteralPath $exitPath
"PHASE52_PW_END=$(Get-Date -Format o)" | Add-Content -LiteralPath $exitPath
"PHASE52_PW_JSON=$(Test-Path $jsonPath)" | Add-Content -LiteralPath $exitPath
exit $proc.ExitCode
