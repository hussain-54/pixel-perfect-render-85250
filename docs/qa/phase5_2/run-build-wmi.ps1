# Launch Vite production build via cmd redirection so log handles survive parent death.
# Never writes .output/server/index.mjs.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$node = (Get-Command node).Source
$viteJs = Join-Path $repoRoot "node_modules\vite\bin\vite.js"
$stdout = Join-Path $outDir "build-cmd-stdout.txt"
$stderr = Join-Path $outDir "build-cmd-stderr.txt"
$exitFile = Join-Path $outDir "build-cmd-exit.txt"
$launch = Join-Path $outDir "build-wmi-launch.txt"

"PHASE52_CMD_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitFile
$commandLine = "cmd.exe /c `"`"$node`" `"$viteJs`" build > `"$stdout`" 2> `"$stderr`" & echo PHASE52_CMD_VITE_EXIT:%ERRORLEVEL%>> `"$exitFile`"`""
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = $commandLine
  CurrentDirectory = $repoRoot
}
@(
  "PHASE52_WMI_START=$(Get-Date -Format o)"
  "PHASE52_WMI_RETURN=$($created.ReturnValue)"
  "PHASE52_WMI_PID=$($created.ProcessId)"
  "PHASE52_WMI_CMD=$commandLine"
) | Set-Content -LiteralPath $launch

if ($created.ReturnValue -ne 0) { exit 1 }
Write-Output "PHASE52_WMI_PID=$($created.ProcessId)"
exit 0
