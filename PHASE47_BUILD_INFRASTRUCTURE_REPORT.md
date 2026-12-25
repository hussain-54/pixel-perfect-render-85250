# GlobalRoots — Phase 4.7 Build Infrastructure Report

**Date:** 2026-12-24  
**Scope:** Root-cause diagnosis of the interrupted Vite/Nitro production build, plus a separate Playwright host investigation.  
**Not done:** reset/clean, commit, push, deploy, remote SQL apply, production DB writes, auth/RLS/schema changes, fake `index.mjs`.

Phase 4.6 security files were preserved and not weakened.

---

## 1. Proven build termination root cause, or clearly unknown

**Proven mechanism:** the Windows production `node`/`vite build` process is hard-terminated before Nitro writes `.output/server/index.mjs`.

Evidence that this is a hard kill, not a normal compiler failure:

- A `--import` trace hook recorded `START` for the Vite PID and **never** recorded Node `exit`, `beforeExit`, `uncaughtException`, `unhandledRejection`, or a signal event. See [docs/qa/phase47/trace-exit-detached.txt](docs/qa/phase47/trace-exit-detached.txt).
- On Windows, Node `exit` handlers do not run when the process is terminated with `TerminateProcess`.
- Vite stdout/stderr for the traced runs were empty. No `error during build`, no Rolldown stack, no Nitro failure line.
- No Application Error for `node.exe` and no new `node.exe` crash dump were found. The newest dump remains `node.exe.18052.dmp` from 2026-12-12.

**Not proven:** the exact external actor.

| Candidate | Result |
| --- | --- |
| TanStack/Vite/Nitro config defect | Not supported. `tanstackStart({ server: { entry: "server" } })` + `nitro()` remain in place. `src/server.ts` exists. |
| Corrupt JPEG assets | Rejected. See section 4. |
| Proven Rolldown abort | Not proven. Override mismatch is real, but no abort log or native crash was captured. |
| Agent job cutoff alone | Incomplete explanation. The agent shell **is** in a Windows job, and quiet shells still return early. A detached Vite build still died after its launcher had already exited. |
| 360 Total Security | Possible, not proven. `QHActiveDefense`, `QHSafeTray`, and `QHWatchdog` are running. Bundled Chromium is still missing `chrome_elf.dll` and `D3DCompiler_47.dll`. No 360 quarantine log was readable. Protection was not disabled. |
| OOM | Not proven. Free RAM during Phase 4.7 builds was about 2.6–3.1 GB. No Resource-Exhaustion event. |

The JPEG rewrite remains a **stop-point marker**. It is not the root cause.

A successful production build was **not** established on this host.

---

## 2. Process-level evidence

Working tree at start: branch `main`, tracking `origin/main`, 191 modified, 44 untracked, 0 staged. Nothing was reset or committed.

| Observation | Evidence |
| --- | --- |
| Agent shell in a job object | `CURRENT_SHELL_IN_JOB=True` |
| Streamed 70s Node probe | Survived, `CUTOFF_PROBE_EXIT=0` |
| `Start-Process -Wait` exit code | Reported `0` for `process.exit(7)` |
| Real `Process.ExitCode` | `7` when the handle was waited correctly |
| Last 2 days Application Error / Resource Exhaustion | 0 matching events |
| `schtasks /Create` | Access denied |
| Agent-hosted harness | Died ~70s, no `meta.json`, lock left behind, JPEG rewrite 05:36:20 |
| WMI harness | Died after 2 heartbeats, no JPEG rewrite |
| Start-Process harness | Died ~43s, JPEG rewrite 05:41:54 |
| Traced `vite build` | `START` only; hard death; empty stdio; JPEG rewrite |

Harness and probe artifacts live under [docs/qa/phase47/](docs/qa/phase47/).

Owner-controlled local runner, not successfully completed in this agent session:

- [scripts/phase47-build-harness.mjs](scripts/phase47-build-harness.mjs)
- [docs/qa/phase47/run-build-harness.ps1](docs/qa/phase47/run-build-harness.ps1)

---

## 3. Rolldown dependency compatibility

The override is active.

| Item | Value |
| --- | --- |
| `package.json` override | `"rolldown": "1.2.1"` |
| Installed `rolldown` | `1.2.1` |
| Installed native binding | `@rolldown/binding-win32-x64-msvc@1.2.1` present |
| Vite `8.3.8` declared range | `~1.2.18` |
| `npm ls` | `nitro` → `rolldown@1.2.1 overridden`; `vite` → `rolldown@1.2.1 deduped` |
| Declared range satisfied | **No** |
| `import 'rolldown'` | Succeeded, `ROLLDOWN_LOAD_EXIT=0` |
| Lockfile `overrides` key | Absent; install still resolved `1.2.1` |

The override was **not** changed. No full-duration build completed, so a Rolldown `1.2.1` abort was not proven. No reinstall or major upgrade was performed.

---

## 4. JPEG copy investigation

The four previously rewritten files are hashed client assets from `src/assets`, not `public/` copies.

| Source | Hashed output | Bytes | Dimensions | JPEG SOI/EOI | Independent copy |
| --- | --- | --- | --- | --- | --- |
| `src/assets/consult.jpg` | `consult-Pa3JauXz.jpg` | 124492 | 1200×912 | valid | Copy-Item and Node copy matched SHA-256 |
| `src/assets/dest-canada.jpg` | `dest-canada-CO5czpua.jpg` | 125114 | 768×960 | valid | matched |
| `src/assets/dest-finland.jpg` | `dest-finland-BYd_AAWn.jpg` | 127668 | 768×960 | valid | matched |
| `src/assets/dest-france.jpg` | `dest-france-CQnTI-2r.jpg` | 123517 | 768×960 | valid | matched |

Also checked:

- Filenames are ASCII.
- Files are not read-only.
- No duplicate hashed filenames.
- Hashed output bytes match the source files.
- Current interrupted `.output/public` is missing hashed outputs for `dest-australia.jpg` and `dest-china.jpg`. Those source files themselves are valid JPEGs.

No brand asset was compressed, resized, renamed, or removed.

Details: [docs/qa/phase47/jpeg-isolate-20261224-053154/](docs/qa/phase47/jpeg-isolate-20261224-053154/).

---

## 5. Windows build result

**FAIL / incomplete.** No Windows run produced a real process completion plus Nitro server output.

`node scripts/assert-production-build.mjs` exit **1**: `.output/server/index.mjs` is missing.

Current artifacts after the last interrupted run:

| Artifact | Status |
| --- | --- |
| `.output/public` | Present, 140 files, mixed timestamps. Partial client emit. |
| `.output/server` | Absent |
| `.output/server/index.mjs` | Absent |
| `.output/nitro.json` | Absent |

`"build"` remains `vite build && node scripts/assert-production-build.mjs`.

---

## 6. Linux/CI build result, if tested

**NOT TESTED.**

- WSL has no usable distro.
- Docker is not installed.
- The repo has no GitHub Actions workflow.
- WSL was not installed. No workflow was added. Nothing was pushed.

A later Linux pass would not automatically prove Windows compatibility.

See [docs/qa/phase47/linux-ci.txt](docs/qa/phase47/linux-ci.txt).

---

## 7. Actual Nitro server output evidence

**None.**

No placeholder server file was written. Partial `.output/public` is not a production build.

---

## 8. Production route smoke results

**NOT RUN.** There was no `.output/server/index.mjs` to start.

Mode A development server `http://127.0.0.1:3000` returned HTTP 200 for `/` and `/sign-in`. That is not production Nitro smoke.

See [docs/qa/phase47/prod-smoke.txt](docs/qa/phase47/prod-smoke.txt).

---

## 9. Playwright smoke results

**NOT COMPLETED** on this host during Phase 4.7.

Separate from the production-build diagnosis:

- `npx playwright test e2e/auth/sign-in.spec.ts --project=chromium --list` discovered 16 tests. That is not a run result.
- Sign-in/logout smoke, homepage smoke, Finance/HR route smoke, and the full suite did not produce a completed reporter result.
- Agent-hosted Playwright stayed quiet long enough for shell cutoff.
- Heartbeat wrappers still died around 43–50s.
- Detached Playwright children also died, with empty list files and no JSON/HTML.
- Bundled Chromium cannot launch: `chrome_elf.dll` and `D3DCompiler_47.dll` are missing.
- Mode A still logs `NitroViteError: Vite environment "nitro" is unavailable` 503s.
- Phase 4.6 logout failure remains documented: `read ECONNRESET` and `<vite-error-overlay>`.

See [docs/qa/phase47/playwright-recovery-attempts.md](docs/qa/phase47/playwright-recovery-attempts.md).

---

## 10. Full Playwright counts if completed

**Phase 4.7 full Chromium suite: not completed.** No discovered/passed/failed/skipped totals are claimed for this phase.

Historical Phase 4.6 counted run, not reused as a Phase 4.7 pass:

| Item | Value |
| --- | --- |
| Discovered | 156 |
| Passed | 143 |
| Failed | 1 |
| Skipped | 12 |

Skipped tests are not passes. Specialty Accounts/HR remain blocked without credentials.

---

## 11. Files and dependencies changed

Added:

- [scripts/phase47-build-harness.mjs](scripts/phase47-build-harness.mjs)
- [docs/qa/phase47/](docs/qa/phase47/) diagnostic artifacts and owner runner
- [PHASE47_BUILD_INFRASTRUCTURE_REPORT.md](PHASE47_BUILD_INFRASTRUCTURE_REPORT.md)

Unchanged:

- `package.json` / `package-lock.json` Rolldown override
- Vite / Nitro / TanStack versions
- `vercel.json`
- Phase 4.6 migrations, assert script, and regression tests
- Auth, RLS, schema, Finance/HR product behavior

No dependency install was performed.

---

## 12. Remaining owner actions

1. Run the production build in a local PowerShell window that is **not** an agent job, from the repo root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\docs\qa\phase47\run-build-harness.ps1
```

Accept the result only if the harness prints a real exit code, `.output/server/index.mjs` is non-empty, `node scripts/assert-production-build.mjs` exits 0, and `node .output/server/index.mjs` returns HTTP 200 for `/` and `/sign-in`.

2. If that local run is also hard-killed, ask the 360 Total Security administrator to review whether `node.exe` / Vite writes under this repo are being terminated. Do not disable protection without that review.

3. Provide a clean Linux runner if Windows still cannot finish: `npm ci`, `npm run build`, same artifact and smoke checks.

4. Apply, in order, after review. A local file is not live RLS.

   - `supabase/migrations/20261224120000_hr_leave_update_restrict.sql`  
     Verify: employee JWT cannot UPDATE own leave to `approved`/`rejected`; employee can cancel own pending leave; HR mutate can approve/reject.
   - `supabase/migrations/20261224130000_finance_desk_matrix_rls.sql`  
     Verify: `banking_finance >= 1` can SELECT desk rows; `>= 2` can mutate; counsellor/student/HR remain denied; `office_ops` seed view does not gain mutate.
   - `supabase/migrations/20261224140000_university_fee_verify_rpc.sql`  
     Verify: Accounts/Manager/Admin can call `verify_university_fee_obligation`; table UPDATE cannot set `verified`/`waived`/`rejected`; claim path still works.

5. After apply, run JWT/PostgREST negative tests. Do not treat this report as live RLS.

6. Provide `E2E_ACC_*` / `E2E_HR_*` and other specialty credentials on disposable staging before claiming live desk E2E.

7. Re-run Playwright on a host that can keep the process alive for the full suite, persisting list, JSON, HTML, and the real exit code.

8. Do not deploy until a verifiable Nitro server build exists.

---

## 13. Separate Windows, CI, and Vercel readiness assessments

### Windows

**NO-GO.**

The production Node/Vite process is hard-terminated before Nitro emit. No `index.mjs`. Production smoke not run. Playwright smoke/full suite not completed on this host during Phase 4.7.

### CI

**NO-GO / NOT TESTED.**

No Linux runner, WSL distro, Docker, or workflow was available. CI was not used to paper over the Windows failure.

### Vercel

**NO-GO.**

`vercel.json` still says `"framework": "tanstack-start"`. That hint is not a successful production build. Vercel deploy was not attempted. A Vercel Linux builder might behave differently, but that is untested and would still need the same Nitro artifact proof.

### Overall

**NO-GO** for production deploy.

Phase 4.6 SQL remains authored and unapplied. Local migration files are not live security fixes.
