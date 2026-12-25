$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$waiter = Join-Path $repoRoot "docs\qa\phase5_2\run-playwright-auth-wait.ps1"
$commandLine = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$waiter`""
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = $commandLine
  CurrentDirectory = $repoRoot
}
if ($created.ReturnValue -ne 0) { exit 1 }
Write-Output "PHASE52_PW_AUTH_WMI_PID=$($created.ProcessId)"
