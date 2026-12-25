# Focused Chromium Playwright run for admin applications and auth logout.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
$stdout = Join-Path $outDir "playwright-focus-stdout.txt"
$stderr = Join-Path $outDir "playwright-focus-stderr.txt"
$exitFile = Join-Path $outDir "playwright-focus-exit.txt"
$launch = Join-Path $outDir "playwright-focus-wmi-launch.txt"
"PHASE52_PW_FOCUS_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitFile
$commandLine = "cmd.exe /c `"set PLAYWRIGHT_USE_SYSTEM_CHROME=1&& set PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000&& npx playwright test e2e/admin/portal.spec.ts e2e/auth/sign-in.spec.ts --project=chromium > `"$stdout`" 2> `"$stderr`" & echo PHASE52_PW_FOCUS_EXIT:%ERRORLEVEL%>> `"$exitFile`"`""
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = $commandLine
  CurrentDirectory = $repoRoot
}
@(
  "PHASE52_PW_FOCUS_WMI_START=$(Get-Date -Format o)"
  "PHASE52_PW_FOCUS_WMI_PID=$($created.ProcessId)"
) | Set-Content -LiteralPath $launch
if ($created.ReturnValue -ne 0) { exit 1 }
Write-Output "PHASE52_PW_FOCUS_WMI_PID=$($created.ProcessId)"
