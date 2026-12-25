# Start Mode A without a console window so Ctrl+C on other cmd sessions cannot stop Vite.
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
$stdout = Join-Path $outDir "mode-a-stdout.txt"
$stderr = Join-Path $outDir "mode-a-stderr.txt"
$node = (Get-Command node).Source
$viteJs = Join-Path $repoRoot "node_modules\vite\bin\vite.js"
$proc = Start-Process -FilePath $node -ArgumentList @("`"$viteJs`"", "--host", "127.0.0.1", "--port", "3000") -WorkingDirectory $repoRoot -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru -WindowStyle Hidden
$null = $proc.Handle
@(
  "PHASE52_MODEA_HIDDEN_START=$(Get-Date -Format o)"
  "PHASE52_MODEA_HIDDEN_PID=$($proc.Id)"
) | Set-Content -LiteralPath (Join-Path $outDir "mode-a-hidden-launch.txt")
Write-Output "PHASE52_MODEA_HIDDEN_PID=$($proc.Id)"
