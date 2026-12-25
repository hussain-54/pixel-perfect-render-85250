# Phase 4.6 first counted Chromium run

This note preserves the first completed counted suite from 2026-12-24, Mode A `http://127.0.0.1:3000`, `workers: 1`.

The original `playwright-chromium-list.txt` from that run was later overwritten by interrupted reruns. Counts below were taken from that completed list before overwrite.

| Item | Value |
| --- | --- |
| Browser | Installed Google Chrome via `PLAYWRIGHT_USE_SYSTEM_CHROME=1` (`channel: "chrome"`). Bundled Chromium 1260 could not be installed: 360 Total Security denied writes of `chrome_elf.dll` and `D3DCompiler_47.dll`. |
| Discovered | 156 |
| Passed | 143 |
| Failed | 1 |
| Skipped | 12 |
| Unexpected pass / flaky | 0 observed |
| Suite wall time | about 18.5 minutes (`1113883` ms shell elapsed, including startup) |
| Reporter finalization | JSON/HTML were not persisted; the shell ended after test 156 without the list summary line |

## Failed test

- `e2e/auth/sign-in.spec.ts` › logout returns to public/auth surface
- `TimeoutError: locator.click` on Sign out
- Cause: `<vite-error-overlay>` intercepted pointer events after Vite `read ECONNRESET`
- Vite log: `3:13:58 AM` and `3:16:56 AM [vite] Internal server error: read ECONNRESET`
- Earlier isolated `e2e/auth/sign-in.spec.ts` smoke: 16/16 passed, including logout

## Skipped tests and reasons

1. `full inbox recovery chain` — `BLOCKED: needs dedicated test inbox + Supabase redirect allow-list for http://127.0.0.1:3000/reset-password`
2. `password reset end-to-end email` — `BLOCKED: password email lifecycle needs Supabase redirect allow-list + inbox access`
3. Accounts finance and banking read-only smoke — `BLOCKED: set E2E_ACC_EMAIL and E2E_ACC_PASSWORD for Accounts E2E`
4. Front Desk dashboard + register dry-run — `BLOCKED: set E2E_FD_EMAIL and E2E_FD_PASSWORD for Front Desk E2E`
5. Front Desk smoke — `BLOCKED: set E2E_FD_EMAIL and E2E_FD_PASSWORD for Front Desk E2E`
6. Accounts / finance smoke — `BLOCKED: set E2E_ACC_EMAIL and E2E_ACC_PASSWORD for Accounts E2E`
7. Admission Team smoke — `BLOCKED: set E2E_AO_EMAIL and E2E_AO_PASSWORD for Admission Team E2E`
8. HR desk smoke — `BLOCKED: set E2E_HR_EMAIL and E2E_HR_PASSWORD for HR E2E`
9. Digital Marketing desk smoke — `BLOCKED: set E2E_MKT_EMAIL and E2E_MKT_PASSWORD for Digital Marketing E2E`
10. Office Ops desk smoke — `BLOCKED: set E2E_OPS_EMAIL and E2E_OPS_PASSWORD for Office Ops E2E`
11. Manager desk smoke — `BLOCKED: set E2E_MGR_EMAIL and E2E_MGR_PASSWORD for Manager E2E`
12. Student lifecycle FD→fee→student portal — `BLOCKED: needs disposable staging + E2E_FD_* + E2E_ACC_* + E2E_ALLOW_MUTATIONS=1`

Skipped tests are not passes. Live Accounts/HR specialty workflows remain blocked without credentials. No production mutations were run.
