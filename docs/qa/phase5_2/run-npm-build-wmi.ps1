# Run the documented `npm run build` command outside the agent job.
# Never writes .output/server/index.mjs.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
$stdout = Join-Path $outDir "npm-build-stdout.txt"
$stderr = Join-Path $outDir "npm-build-stderr.txt"
$exitFile = Join-Path $outDir "npm-build-exit.txt"
$launch = Join-Path $outDir "npm-build-wmi-launch.txt"
"PHASE52_NPM_BUILD_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitFile
$commandLine = "cmd.exe /c `"npm run build > `"$stdout`" 2> `"$stderr`" & echo PHASE52_NPM_BUILD_EXIT:%ERRORLEVEL%>> `"$exitFile`"`""
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = $commandLine
  CurrentDirectory = $repoRoot
}
@(
  "PHASE52_NPM_WMI_START=$(Get-Date -Format o)"
  "PHASE52_NPM_WMI_RETURN=$($created.ReturnValue)"
  "PHASE52_NPM_WMI_PID=$($created.ProcessId)"
) | Set-Content -LiteralPath $launch
if ($created.ReturnValue -ne 0) { exit 1 }
Write-Output "PHASE52_NPM_WMI_PID=$($created.ProcessId)"
exit 0
