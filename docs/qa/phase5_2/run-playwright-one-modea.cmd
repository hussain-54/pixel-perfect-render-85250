@echo off
setlocal
cd /d "%~dp0..\..\.."
set PLAYWRIGHT_USE_SYSTEM_CHROME=1
set PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
set FORCE_COLOR=0
echo PHASE52_PW_ONE_MODEA_START=%DATE% %TIME%> "docs\qa\phase5_2\playwright-one-modea-exit.txt"
node ".\node_modules\@playwright\test\cli.js" test e2e/admin/portal.spec.ts --config=docs/qa/phase5_2/playwright.mode-a.config.ts --project=chromium --grep dashboard --reporter=list --workers=1 > "docs\qa\phase5_2\playwright-one-modea-stdout.txt" 2> "docs\qa\phase5_2\playwright-one-modea-stderr.txt"
echo PHASE52_PW_ONE_MODEA_EXIT=%ERRORLEVEL%>> "docs\qa\phase5_2\playwright-one-modea-exit.txt"
echo PHASE52_PW_ONE_MODEA_END=%DATE% %TIME%>> "docs\qa\phase5_2\playwright-one-modea-exit.txt"
exit /b %ERRORLEVEL%
