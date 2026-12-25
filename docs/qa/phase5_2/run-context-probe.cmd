@echo off
setlocal
cd /d "%~dp0..\..\.."
echo PHASE52_CONTEXT_PROBE_START=%DATE% %TIME%> "docs\qa\phase5_2\context-probe-exit.txt"
node "docs\qa\phase5_2\probe-playwright-context.mjs" > "docs\qa\phase5_2\context-probe-stdout.txt" 2> "docs\qa\phase5_2\context-probe-stderr.txt"
echo PHASE52_CONTEXT_PROBE_EXIT=%ERRORLEVEL%>> "docs\qa\phase5_2\context-probe-exit.txt"
echo PHASE52_CONTEXT_PROBE_END=%DATE% %TIME%>> "docs\qa\phase5_2\context-probe-exit.txt"
