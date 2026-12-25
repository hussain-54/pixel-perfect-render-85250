@echo off
setlocal
cd /d "%~dp0..\..\.."
set PLAYWRIGHT_USE_SYSTEM_CHROME=1
echo PHASE53_PW_LIST_START=%DATE% %TIME%> "docs\qa\phase5_3\playwright-list-exit.txt"
node ".\node_modules\@playwright\test\cli.js" test --project=chromium --list > "docs\qa\phase5_3\playwright-list-stdout.txt" 2> "docs\qa\phase5_3\playwright-list-stderr.txt"
echo PHASE53_PW_LIST_EXIT=%ERRORLEVEL%>> "docs\qa\phase5_3\playwright-list-exit.txt"
echo PHASE53_PW_LIST_END=%DATE% %TIME%>> "docs\qa\phase5_3\playwright-list-exit.txt"
