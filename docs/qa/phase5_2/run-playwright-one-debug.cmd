@echo off
setlocal
cd /d "%~dp0..\..\.."
set PLAYWRIGHT_USE_SYSTEM_CHROME=1
set PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
set DEBUG=pw:webserver,pw:browser*
set FORCE_COLOR=0
echo PHASE52_PW_ONE_DEBUG_START=%DATE% %TIME%> "docs\qa\phase5_2\playwright-one-debug-exit.txt"
node ".\node_modules\@playwright\test\cli.js" test e2e/admin/portal.spec.ts --project=chromium --grep dashboard --reporter=list --workers=1 > "docs\qa\phase5_2\playwright-one-debug-stdout.txt" 2> "docs\qa\phase5_2\playwright-one-debug-stderr.txt"
set EXITCODE=%ERRORLEVEL%
echo PHASE52_PW_ONE_DEBUG_EXIT=%EXITCODE%>> "docs\qa\phase5_2\playwright-one-debug-exit.txt"
echo PHASE52_PW_ONE_DEBUG_END=%DATE% %TIME%>> "docs\qa\phase5_2\playwright-one-debug-exit.txt"
exit /b %EXITCODE%
