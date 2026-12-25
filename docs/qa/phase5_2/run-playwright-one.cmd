@echo off
setlocal
cd /d "%~dp0..\..\.."
set PLAYWRIGHT_USE_SYSTEM_CHROME=1
set PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
set FORCE_COLOR=0
echo PHASE52_PW_ONE_START=%DATE% %TIME%> "docs\qa\phase5_2\playwright-one-exit.txt"
npx playwright test e2e/admin/portal.spec.ts --project=chromium --grep dashboard > "docs\qa\phase5_2\playwright-one-stdout.txt" 2> "docs\qa\phase5_2\playwright-one-stderr.txt"
set EXITCODE=%ERRORLEVEL%
echo PHASE52_PW_ONE_EXIT=%EXITCODE%>> "docs\qa\phase5_2\playwright-one-exit.txt"
echo PHASE52_PW_ONE_END=%DATE% %TIME%>> "docs\qa\phase5_2\playwright-one-exit.txt"
exit /b %EXITCODE%
