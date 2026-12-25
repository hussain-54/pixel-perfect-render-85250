# Phase 5 Playwright recovery attempts

Mode A `http://127.0.0.1:3000/sign-in` returned HTTP 200. `/` later returned HTTP 200 after the first compile.
Bundled Chromium remains unusable on this host (`chrome_elf.dll` path check failed). System Chrome was requested with `PLAYWRIGHT_USE_SYSTEM_CHROME=1`.
`.env.e2e` is absent. `E2E_ACC_*` is unset.

| Attempt | Outcome |
| --- | --- |
| `npx playwright test --project=chromium --list` | PASS. **156** tests discovered in 11 files. Discovery is not a run result. See [playwright-discovery.txt](./playwright-discovery.txt). |
| Agent-hosted sign-in smoke | Shell returned ~46s with empty stdout and fake exit 0. JSON/HTML absent. `test-results` showed an unfinished logout artifact. **NOT COMPLETED.** |
| Detached `Start-Process npx.cmd` smoke | Launcher died ~43s with fake exit 0. List and stderr files empty. Child PID gone. JSON/HTML absent. **NOT COMPLETED.** |

Full Chromium suite: **NOT COMPLETED**.

Discovered / passed / failed / skipped counts for Phase 5: **not claimed**.

Skipped specialty and inbox tests were not counted as passes.

Historical Phase 4.6 counted run (not reused as a Phase 5 pass): 156 discovered / 143 passed / 1 failed / 12 skipped.
