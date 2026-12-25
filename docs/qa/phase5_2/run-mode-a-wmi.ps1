# Start Mode A Vite DEV server outside the agent job.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
$stdout = Join-Path $outDir "mode-a-stdout.txt"
$stderr = Join-Path $outDir "mode-a-stderr.txt"
$launch = Join-Path $outDir "mode-a-wmi-launch.txt"
$commandLine = "cmd.exe /c `"npm run dev:e2e > `"$stdout`" 2> `"$stderr`"`""
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = $commandLine
  CurrentDirectory = $repoRoot
}
@(
  "PHASE52_MODEA_WMI_START=$(Get-Date -Format o)"
  "PHASE52_MODEA_WMI_RETURN=$($created.ReturnValue)"
  "PHASE52_MODEA_WMI_PID=$($created.ProcessId)"
) | Set-Content -LiteralPath $launch
if ($created.ReturnValue -ne 0) { exit 1 }
Write-Output "PHASE52_MODEA_WMI_PID=$($created.ProcessId)"
exit 0
