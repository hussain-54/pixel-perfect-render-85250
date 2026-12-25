$ErrorActionPreference = "Continue"
$repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location $repo
$log = Join-Path $repo "docs\qa\phase5_3\playwright-one-monitor.txt"
$cmd = Join-Path $repo "docs\qa\phase5_3\run-playwright-one.cmd"
"MONITOR_START=$(Get-Date -Format o)" | Set-Content $log
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = "cmd.exe /c `"$cmd`""
  CurrentDirectory = $repo
}
"WMI_PID=$($created.ProcessId) RETURN=$($created.ReturnValue)" | Add-Content $log
for ($i = 0; $i -lt 40; $i++) {
  $stamp = Get-Date -Format o
  $procs = Get-CimInstance Win32_Process | Where-Object {
    $_.ProcessId -eq $created.ProcessId -or
    $_.ParentProcessId -eq $created.ProcessId -or
    ($_.CommandLine -and $_.CommandLine -match 'playwright\\test\\cli|@playwright\\test')
  }
  $chromeKids = @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object {
    $_.ParentProcessId -and ($procs.ProcessId -contains $_.ParentProcessId)
  })
  $alive = @($procs | ForEach-Object { "$($_.ProcessId):$($_.Name)" }) -join ","
  "T=$i AT=$stamp ALIVE=[$alive] CHROME_KIDS=$($chromeKids.Count)" | Add-Content $log
  if (-not $procs) {
    "MONITOR_DEAD_AT=$stamp LOOP=$i" | Add-Content $log
    break
  }
  Start-Sleep -Seconds 2
}
if (Test-Path (Join-Path $repo "docs\qa\phase5_3\playwright-one-exit.txt")) {
  "EXIT_FILE:" | Add-Content $log
  Get-Content (Join-Path $repo "docs\qa\phase5_3\playwright-one-exit.txt") | Add-Content $log
}
"STDOUT_LEN=$((Get-Item (Join-Path $repo 'docs\qa\phase5_3\playwright-one-stdout.txt') -ErrorAction SilentlyContinue).Length)" | Add-Content $log
"STDERR_LEN=$((Get-Item (Join-Path $repo 'docs\qa\phase5_3\playwright-one-stderr.txt') -ErrorAction SilentlyContinue).Length)" | Add-Content $log
"MONITOR_END=$(Get-Date -Format o)" | Add-Content $log
