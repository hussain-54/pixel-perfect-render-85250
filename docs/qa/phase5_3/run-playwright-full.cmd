@echo off
setlocal
cd /d "%~dp0..\..\.."
set PLAYWRIGHT_USE_SYSTEM_CHROME=1
set PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
set PLAYWRIGHT_JSON_OUTPUT_FILE=%CD%\docs\qa\phase5_3\playwright-chromium.json
set PLAYWRIGHT_HTML_OUTPUT_DIR=%CD%\docs\qa\phase5_3\playwright-report
set FORCE_COLOR=0
echo PHASE53_PW_FULL_START=%DATE% %TIME%> "docs\qa\phase5_3\playwright-full-exit.txt"
node ".\node_modules\@playwright\test\cli.js" test --project=chromium --reporter=list,html,json > "docs\qa\phase5_3\playwright-full-stdout.txt" 2> "docs\qa\phase5_3\playwright-full-stderr.txt"
echo PHASE53_PW_FULL_EXIT=%ERRORLEVEL%>> "docs\qa\phase5_3\playwright-full-exit.txt"
echo PHASE53_PW_FULL_END=%DATE% %TIME%>> "docs\qa\phase5_3\playwright-full-exit.txt"
if exist "docs\qa\phase5_3\playwright-chromium.json" (
  echo PHASE53_PW_FULL_JSON=True>> "docs\qa\phase5_3\playwright-full-exit.txt"
) else (
  echo PHASE53_PW_FULL_JSON=False>> "docs\qa\phase5_3\playwright-full-exit.txt"
)
