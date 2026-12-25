$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Set-Location -LiteralPath $repoRoot
$outDir = Join-Path $repoRoot "docs\qa\phase5_2"
$stdout = Join-Path $outDir "playwright-blog-stdout.txt"
$stderr = Join-Path $outDir "playwright-blog-stderr.txt"
$exitFile = Join-Path $outDir "playwright-blog-exit.txt"
$env:PLAYWRIGHT_USE_SYSTEM_CHROME = "1"
$env:PLAYWRIGHT_BASE_URL = "http://127.0.0.1:3000"
"PHASE52_PW_BLOG_START=$(Get-Date -Format o)" | Set-Content -LiteralPath $exitFile
$npx = (Get-Command npx.cmd).Source
$proc = Start-Process -FilePath $npx -ArgumentList @(
  "playwright", "test", "e2e/admin/portal.spec.ts", "--project=chromium", "--grep", "sidebar module /admin/blog"
) -WorkingDirectory $repoRoot -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru -WindowStyle Hidden
$null = $proc.Handle
"PHASE52_PW_BLOG_PID=$($proc.Id)" | Add-Content -LiteralPath $exitFile
$proc.WaitForExit()
"PHASE52_PW_BLOG_EXIT=$($proc.ExitCode)" | Add-Content -LiteralPath $exitFile
"PHASE52_PW_BLOG_END=$(Get-Date -Format o)" | Add-Content -LiteralPath $exitFile
exit $proc.ExitCode
