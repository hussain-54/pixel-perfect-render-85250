$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$script = Join-Path $repoRoot "docs\qa\phase5_8\run-pw-one.mjs"
$launch = Join-Path $repoRoot "docs\qa\phase5_8\playwright-one-wmi-launch.txt"
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = "node `"$script`""
  CurrentDirectory = $repoRoot
}
@(
  "PHASE58_PW_ONE_WMI_START=$(Get-Date -Format o)"
  "PHASE58_PW_ONE_WMI_RETURN=$($created.ReturnValue)"
  "PHASE58_PW_ONE_WMI_PID=$($created.ProcessId)"
) | Set-Content -LiteralPath $launch
if ($created.ReturnValue -ne 0) { exit 1 }
Write-Output "PHASE58_PW_ONE_WMI_PID=$($created.ProcessId)"
exit 0
