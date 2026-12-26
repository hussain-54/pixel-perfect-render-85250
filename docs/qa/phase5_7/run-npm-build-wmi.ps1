# Run production build outside the agent job. Never writes .output/server/index.mjs.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_7"
$stdout = Join-Path $outDir "npm-build-wmi-stdout.txt"
$stderr = Join-Path $outDir "npm-build-wmi-stderr.txt"
$exitFile = Join-Path $outDir "npm-build-wmi-exit.txt"
$launch = Join-Path $outDir "npm-build-wmi-launch.txt"
"PHASE57_NPM_BUILD_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitFile
$commandLine = "cmd.exe /c `"npm run build > `"$stdout`" 2> `"$stderr`" & echo PHASE57_NPM_BUILD_EXIT:%ERRORLEVEL%>> `"$exitFile`"`""
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = $commandLine
  CurrentDirectory = $repoRoot
}
@(
  "PHASE57_NPM_WMI_START=$(Get-Date -Format o)"
  "PHASE57_NPM_WMI_RETURN=$($created.ReturnValue)"
  "PHASE57_NPM_WMI_PID=$($created.ProcessId)"
) | Set-Content -LiteralPath $launch
if ($created.ReturnValue -ne 0) { exit 1 }
Write-Output "PHASE57_NPM_WMI_PID=$($created.ProcessId)"
exit 0
