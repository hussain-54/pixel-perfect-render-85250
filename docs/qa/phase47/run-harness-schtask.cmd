@echo off
cd /d "%~dp0\..\..\.."
echo SCHTASK_START=%DATE% %TIME%> "docs\qa\phase47\schtask-harness-status.txt"
node "scripts\phase47-build-harness.mjs" >> "docs\qa\phase47\schtask-harness-status.txt" 2>&1
echo SCHTASK_HARNESS_EXIT=%ERRORLEVEL%>> "docs\qa\phase47\schtask-harness-status.txt"
echo SCHTASK_END=%DATE% %TIME%>> "docs\qa\phase47\schtask-harness-status.txt"
if exist ".output\server\index.mjs" (echo INDEX=True>> "docs\qa\phase47\schtask-harness-status.txt") else (echo INDEX=False>> "docs\qa\phase47\schtask-harness-status.txt")
