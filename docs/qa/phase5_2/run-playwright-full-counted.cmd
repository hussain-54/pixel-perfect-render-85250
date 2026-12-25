@echo off
setlocal
cd /d "%~dp0..\..\.."
set PLAYWRIGHT_USE_SYSTEM_CHROME=1
set PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
set PLAYWRIGHT_JSON_OUTPUT_FILE=%CD%\docs\qa\phase5_2\playwright-chromium.json
set PLAYWRIGHT_HTML_OUTPUT_DIR=%CD%\docs\qa\phase5_2\playwright-report
set FORCE_COLOR=0
echo PHASE52_PW_FULL_COUNTED_CMD_START=%DATE% %TIME%> "docs\qa\phase5_2\playwright-full-counted-exit.txt"
echo PHASE52_PW_FULL_COUNTED_CMD_PID=%RANDOM%>> "docs\qa\phase5_2\playwright-full-counted-exit.txt"
npx playwright test --project=chromium > "docs\qa\phase5_2\playwright-full-counted-stdout.txt" 2> "docs\qa\phase5_2\playwright-full-counted-stderr.txt"
set EXITCODE=%ERRORLEVEL%
echo PHASE52_PW_FULL_COUNTED_EXIT=%EXITCODE%>> "docs\qa\phase5_2\playwright-full-counted-exit.txt"
echo PHASE52_PW_FULL_COUNTED_END=%DATE% %TIME%>> "docs\qa\phase5_2\playwright-full-counted-exit.txt"
if exist "docs\qa\phase5_2\playwright-chromium.json" (
  echo PHASE52_PW_FULL_COUNTED_JSON=True>> "docs\qa\phase5_2\playwright-full-counted-exit.txt"
) else (
  echo PHASE52_PW_FULL_COUNTED_JSON=False>> "docs\qa\phase5_2\playwright-full-counted-exit.txt"
)
exit /b %EXITCODE%
