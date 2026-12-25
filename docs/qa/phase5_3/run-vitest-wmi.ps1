$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$outDir = Join-Path $repoRoot "docs\qa\phase5_3"
$stdout = Join-Path $outDir "vitest-stdout.txt"
$stderr = Join-Path $outDir "vitest-stderr.txt"
$exitFile = Join-Path $outDir "vitest-exit.txt"
"PHASE53_VITEST_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitFile
$commandLine = "cmd.exe /c `"npm test > `"$stdout`" 2> `"$stderr`" & echo PHASE53_VITEST_EXIT:%ERRORLEVEL%>> `"$exitFile`"`""
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = $commandLine
  CurrentDirectory = $repoRoot
}
if ($created.ReturnValue -ne 0) { exit 1 }
Write-Output "PHASE53_VITEST_WMI_PID=$($created.ProcessId)"
exit 0
