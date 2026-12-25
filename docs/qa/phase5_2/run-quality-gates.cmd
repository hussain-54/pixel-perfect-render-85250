@echo off
setlocal
cd /d "%~dp0..\..\.."
echo PHASE52_GATES_START=%DATE% %TIME%> "docs\qa\phase5_2\quality-gates-exit.txt"

echo PHASE52_TSC_START=%DATE% %TIME%>> "docs\qa\phase5_2\quality-gates-exit.txt"
npx tsc --noEmit > "docs\qa\phase5_2\tsc-stdout.txt" 2> "docs\qa\phase5_2\tsc-stderr.txt"
echo PHASE52_TSC_EXIT=%ERRORLEVEL%>> "docs\qa\phase5_2\quality-gates-exit.txt"

echo PHASE52_LINT_START=%DATE% %TIME%>> "docs\qa\phase5_2\quality-gates-exit.txt"
npm run lint > "docs\qa\phase5_2\lint-stdout.txt" 2> "docs\qa\phase5_2\lint-stderr.txt"
echo PHASE52_LINT_EXIT=%ERRORLEVEL%>> "docs\qa\phase5_2\quality-gates-exit.txt"

echo PHASE52_VITEST_START=%DATE% %TIME%>> "docs\qa\phase5_2\quality-gates-exit.txt"
npm test > "docs\qa\phase5_2\vitest-stdout.txt" 2> "docs\qa\phase5_2\vitest-stderr.txt"
echo PHASE52_VITEST_EXIT=%ERRORLEVEL%>> "docs\qa\phase5_2\quality-gates-exit.txt"

echo PHASE52_BUILD_START=%DATE% %TIME%>> "docs\qa\phase5_2\quality-gates-exit.txt"
npm run build > "docs\qa\phase5_2\npm-build-20261225-stdout.txt" 2> "docs\qa\phase5_2\npm-build-20261225-stderr.txt"
echo PHASE52_BUILD_EXIT=%ERRORLEVEL%>> "docs\qa\phase5_2\quality-gates-exit.txt"

if exist ".output\server\index.mjs" (
  echo PHASE52_INDEX_PRESENT=True>> "docs\qa\phase5_2\quality-gates-exit.txt"
) else (
  echo PHASE52_INDEX_PRESENT=False>> "docs\qa\phase5_2\quality-gates-exit.txt"
)
if exist ".output\nitro.json" (
  echo PHASE52_NITRO_JSON=True>> "docs\qa\phase5_2\quality-gates-exit.txt"
) else (
  echo PHASE52_NITRO_JSON=False>> "docs\qa\phase5_2\quality-gates-exit.txt"
)

echo PHASE52_GATES_END=%DATE% %TIME%>> "docs\qa\phase5_2\quality-gates-exit.txt"
