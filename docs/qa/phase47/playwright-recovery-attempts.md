# Phase 4.7 Playwright recovery attempts

Mode A `http://127.0.0.1:3000/sign-in` returned HTTP 200 during these attempts.
Bundled Chromium remains unusable: `chrome.exe` exists, but `chrome_elf.dll` and `D3DCompiler_47.dll` are missing.
System Chrome was requested with `PLAYWRIGHT_USE_SYSTEM_CHROME=1`.
`E2E_ACC_*` / `E2E_HR_*` are unset. `.env.e2e` is absent.

Mode A log still contains `NitroViteError: Vite environment "nitro" is unavailable` (HTTP 503).
Phase 4.6 logout failure evidence remains: Vite `read ECONNRESET` plus `<vite-error-overlay>`.

| Attempt | Start (PKT) | Outcome |
| --- | --- | --- |
| `npx playwright test --list` for sign-in | 05:48 | PASS. 16 tests discovered. Not a run result. |
| Agent-hosted sign-in smoke | 05:45 / 05:48 / 05:49 | Shell returned ~45-54s with fake exit 0. No `PW_SIGNIN_EXIT`. |
| Detached PowerShell smoke | 05:46 | Process died. List/JSON/HTML missing. Some traces written. |
| Heartbeat wrapper + Playwright CLI | 05:51 | Heartbeats printed, then shell died ~43s. Child dead. No reports. |
| Detached Node CLI smoke | 05:52 | Dead by 05:53. List file empty. JSON/HTML missing. |
| Heartbeat wrapper, single `loads /sign-in` | 05:54 | Shell died ~50s. No `ONE_EXIT`. Logout trace updated 05:55:30. |
| Detached single `loads /sign-in` | 05:55 | Alive at first poll, dead by 05:56. List empty. JSON/HTML missing. |

No Phase 4.7 smoke or full Chromium suite completed.
Skipped tests were not counted as passes.
The last completed counted Chromium suite remains the Phase 4.6 first run: 156 discovered / 143 passed / 1 failed / 12 skipped. That historical result is not a Phase 4.7 pass.
