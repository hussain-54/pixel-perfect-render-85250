@echo off
setlocal
cd /d "%~dp0..\..\.."
set PLAYWRIGHT_USE_SYSTEM_CHROME=1
set PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
echo PHASE52_PW_LIST_START=%DATE% %TIME%> "docs\qa\phase5_2\playwright-list-exit.txt"
node ".\node_modules\@playwright\test\cli.js" test --project=chromium --list > "docs\qa\phase5_2\playwright-list-stdout.txt" 2> "docs\qa\phase5_2\playwright-list-stderr.txt"
set EXITCODE=%ERRORLEVEL%
echo PHASE52_PW_LIST_EXIT=%EXITCODE%>> "docs\qa\phase5_2\playwright-list-exit.txt"
echo PHASE52_PW_LIST_END=%DATE% %TIME%>> "docs\qa\phase5_2\playwright-list-exit.txt"
exit /b %EXITCODE%
