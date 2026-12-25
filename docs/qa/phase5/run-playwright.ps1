param(
  [Parameter(Mandatory = $true)][string]$Name,
  [Parameter(Mandatory = $true)][string]$TestArgs
)

$ErrorActionPreference = "Continue"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot

$env:PLAYWRIGHT_BROWSERS_PATH = "$env:LOCALAPPDATA\ms-playwright"
$env:PLAYWRIGHT_USE_SYSTEM_CHROME = "1"
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "docs/qa/phase5/$Name.json"
$env:PLAYWRIGHT_HTML_OUTPUT_DIR = "docs/qa/phase5/playwright-report-$Name"
$env:FORCE_COLOR = "0"

$listPath = Join-Path $repoRoot "docs\qa\phase5\$Name-list.txt"
$exitPath = Join-Path $repoRoot "docs\qa\phase5\$Name-exit.txt"
"START=$(Get-Date -Format o)" | Set-Content -Encoding utf8 $exitPath

$argList = @("playwright", "test") + ($TestArgs -split " ") + @("--project=chromium", "--reporter=list")
& npx @argList *>&1 | Tee-Object -FilePath $listPath
$code = $LASTEXITCODE
Add-Content -Encoding utf8 $exitPath "EXIT=$code"
Add-Content -Encoding utf8 $exitPath "END=$(Get-Date -Format o)"
Add-Content -Encoding utf8 $exitPath "JSON=$(Test-Path $env:PLAYWRIGHT_JSON_OUTPUT_FILE)"
Add-Content -Encoding utf8 $exitPath "HTML=$(Test-Path (Join-Path $env:PLAYWRIGHT_HTML_OUTPUT_DIR 'index.html'))"
exit $code
