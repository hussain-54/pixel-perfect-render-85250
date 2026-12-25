@echo off
setlocal
cd /d "%~dp0..\..\.."
set PLAYWRIGHT_USE_SYSTEM_CHROME=1
set PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
set FORCE_COLOR=0
echo PHASE52_PW_PUBLIC_START=%DATE% %TIME%> "docs\qa\phase5_2\playwright-public-exit.txt"
node ".\node_modules\@playwright\test\cli.js" test e2e/public/pages.spec.ts --project=chromium --grep "loads /about" --reporter=list --workers=1 > "docs\qa\phase5_2\playwright-public-stdout.txt" 2> "docs\qa\phase5_2\playwright-public-stderr.txt"
echo PHASE52_PW_PUBLIC_EXIT=%ERRORLEVEL%>> "docs\qa\phase5_2\playwright-public-exit.txt"
echo PHASE52_PW_PUBLIC_END=%DATE% %TIME%>> "docs\qa\phase5_2\playwright-public-exit.txt"
