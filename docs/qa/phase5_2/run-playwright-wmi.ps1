# Launch Chromium Playwright via cmd redirection. Does not skip tests.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$stdout = Join-Path $outDir "playwright-stdout.txt"
$stderr = Join-Path $outDir "playwright-stderr.txt"
$exitFile = Join-Path $outDir "playwright-exit.txt"
$jsonPath = Join-Path $outDir "playwright-chromium.json"
$htmlDir = Join-Path $outDir "playwright-report"
$launch = Join-Path $outDir "playwright-wmi-launch.txt"

"PHASE52_PW_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitFile
$commandLine = "cmd.exe /c `"set PLAYWRIGHT_USE_SYSTEM_CHROME=1&& set PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000&& set PLAYWRIGHT_JSON_OUTPUT_FILE=$jsonPath&& set PLAYWRIGHT_HTML_OUTPUT_DIR=$htmlDir&& npx playwright test --project=chromium > `"$stdout`" 2> `"$stderr`" & echo PHASE52_PW_EXIT:%ERRORLEVEL%>> `"$exitFile`"`""
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = $commandLine
  CurrentDirectory = $repoRoot
}
@(
  "PHASE52_PW_WMI_START=$(Get-Date -Format o)"
  "PHASE52_PW_WMI_RETURN=$($created.ReturnValue)"
  "PHASE52_PW_WMI_PID=$($created.ProcessId)"
  "PHASE52_PW_WMI_CMD=$commandLine"
) | Set-Content -LiteralPath $launch
if ($created.ReturnValue -ne 0) { exit 1 }
Write-Output "PHASE52_PW_WMI_PID=$($created.ProcessId)"
exit 0
