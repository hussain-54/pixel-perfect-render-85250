# Phase 5 production build attempts

Phase 4.7 diagnostics were preserved. The existing harness was reused:

- [scripts/phase47-build-harness.mjs](../../../scripts/phase47-build-harness.mjs)
- [docs/qa/phase47/run-build-harness.ps1](../phase47/run-build-harness.ps1)

No dependency versions were changed. No placeholder `index.mjs` was written.

| Attempt | Evidence | Outcome |
| --- | --- | --- |
| Agent-hosted harness | [docs/qa/phase47/build-2026-12-24T07-20-31-611Z/](../phase47/build-2026-12-24T07-20-31-611Z/) | Died ~40s. Heartbeats printed. No `meta.json`. Stale lock leftover then removed. `.output/server/index.mjs` missing. |
| Detached harness | [build-detached-stdout.txt](./build-detached-stdout.txt), [build-detached-exit.txt](./build-detached-exit.txt), [docs/qa/phase47/build-2026-12-24T07-21-37-578Z/](../phase47/build-2026-12-24T07-21-37-578Z/) | Launcher died ~54s with fake exit 0. Exit file has START/PID only. No EXIT line. Index missing. |

`node scripts/assert-production-build.mjs` exit **1**: `.output/server/index.mjs is missing`.

`.output/public` remains a partial client emit (140 files). That is not a production build.

Linux/CI: **NOT TESTED**. See [linux-ci.txt](./linux-ci.txt).

Owner local runner remains:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\docs\qa\phase47\run-build-harness.ps1
```
