@echo off
setlocal
cd /d "%~dp0..\..\.."
set PLAYWRIGHT_USE_SYSTEM_CHROME=1
set PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
set PLAYWRIGHT_JSON_OUTPUT_FILE=%CD%\docs\qa\phase5_2\playwright-chromium.json
set PLAYWRIGHT_HTML_OUTPUT_DIR=%CD%\docs\qa\phase5_2\playwright-report
echo PHASE52_PW_FULL_START=%DATE% %TIME%> "docs\qa\phase5_2\playwright-full-exit.txt"
npx playwright test --project=chromium > "docs\qa\phase5_2\playwright-full-stdout.txt" 2> "docs\qa\phase5_2\playwright-full-stderr.txt"
set EXITCODE=%ERRORLEVEL%
echo PHASE52_PW_FULL_EXIT=%EXITCODE%>> "docs\qa\phase5_2\playwright-full-exit.txt"
echo PHASE52_PW_FULL_END=%DATE% %TIME%>> "docs\qa\phase5_2\playwright-full-exit.txt"
exit /b %EXITCODE%
