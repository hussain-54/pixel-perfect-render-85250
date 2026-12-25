$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
$stdout = Join-Path $outDir "playwright-stdout.txt"
$stderr = Join-Path $outDir "playwright-stderr.txt"
$exitFile = Join-Path $outDir "playwright-exit.txt"
$jsonPath = Join-Path $outDir "playwright-chromium.json"
$htmlDir = Join-Path $outDir "playwright-report"
$env:PLAYWRIGHT_USE_SYSTEM_CHROME = "1"
$env:PLAYWRIGHT_BASE_URL = "http://127.0.0.1:3000"
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = $jsonPath
$env:PLAYWRIGHT_HTML_OUTPUT_DIR = $htmlDir
"PHASE52_PW_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitFile
$npx = (Get-Command npx.cmd).Source
$proc = Start-Process -FilePath $npx -ArgumentList @(
  "playwright", "test", "--project=chromium"
) -WorkingDirectory $repoRoot -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru -WindowStyle Hidden
$null = $proc.Handle
"PHASE52_PW_PID=$($proc.Id)" | Add-Content -LiteralPath $exitFile
$proc.WaitForExit()
"PHASE52_PW_EXIT=$($proc.ExitCode)" | Add-Content -LiteralPath $exitFile
"PHASE52_PW_END=$(Get-Date -Format o)" | Add-Content -LiteralPath $exitFile
"PHASE52_PW_JSON=$(Test-Path $jsonPath)" | Add-Content -LiteralPath $exitFile
exit $proc.ExitCode
