# Phase 4.6 Playwright recovery attempts after the first counted run

Mode A `http://127.0.0.1:3000/sign-in` returned HTTP 200 during these attempts.

`docs/qa/phase46/playwright-chromium.json` currently on disk from an earlier `--list` dry run is **not** a suite result. Skipped-from-list JSON must not be counted.

## Attempts in this wrap-up

| Attempt | Start (PKT) | Outcome |
| --- | --- | --- |
| Detached `cmd` suite with list redirect | 2026-12-24 04:28 | Processes were alive at 04:29. By 04:33 they were gone. List file stayed empty. No JSON/HTML. |
| Detached Node runner | 04:34 | Heartbeats through 04:34:57, then runner died. No list lines, JSON, or HTML. |
| Agent-shell `npx playwright test --project=chromium` | 04:37 | Trace files updated at 04:38:26. Shell ended at 04:38:27 with fake exit 0 and no `PW_EXIT`. |
| Detached launch | 04:39 | Heartbeat at 04:39:51. Free RAM later measured at 489 MB. No counted result. |
| Agent-shell suite with JSON/HTML env | 04:57 | Trace updated at 04:58:26. Shell ended at 04:58:27 with fake exit 0. |
| Heartbeat wrapper streaming list output | 04:58 | Heartbeats printed. No Playwright list lines. Trace updated at 04:59:33. Shell ended at 04:59:35 with fake exit 0. |

None of these later attempts produced a completed counted suite, JSON report, or HTML report.

The only completed counted Chromium suite remains the first run recorded in [`playwright-first-counted-run.md`](./playwright-first-counted-run.md): **156 discovered / 143 passed / 1 failed / 12 skipped**. Skipped tests are not passes.
