@echo off
setlocal
cd /d "%~dp0..\..\.."
set PLAYWRIGHT_USE_SYSTEM_CHROME=1
echo PHASE52_CHROME_PROBE_START=%DATE% %TIME%> "docs\qa\phase5_2\chrome-probe-exit.txt"
node "docs\qa\phase5_2\probe-chrome-launch.mjs" > "docs\qa\phase5_2\chrome-probe-stdout.txt" 2> "docs\qa\phase5_2\chrome-probe-stderr.txt"
set EXITCODE=%ERRORLEVEL%
echo PHASE52_CHROME_PROBE_EXIT=%EXITCODE%>> "docs\qa\phase5_2\chrome-probe-exit.txt"
echo PHASE52_CHROME_PROBE_END=%DATE% %TIME%>> "docs\qa\phase5_2\chrome-probe-exit.txt"
exit /b %EXITCODE%
