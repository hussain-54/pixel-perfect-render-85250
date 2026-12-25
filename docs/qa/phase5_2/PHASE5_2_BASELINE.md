# Phase 5.2 Baseline — Build Recovery, Test Stabilization, Development Continuation

**Date:** 2026-12-24  
**Scope:** Document the working tree and known local blockers before any Phase 5.2 change.  
**Not done in this step:** dependency changes, build recovery, Playwright fixes, commit, push, deploy, remote SQL, staging setup.

Staging and database verification are **DEFERRED**. This baseline does not connect to any remote database.

---

## 1. Repository

| Item | Evidence |
| --- | --- |
| Branch | `main` tracking `origin/main` at `69f6ced` |
| Dirty tree | **194** modified, **52** untracked, **0** staged, **246** short-status lines |
| Destructive git | Not run |
| Phase 5.1 / 5.1.2 work | Preserved, including `20261224150000_hr_leave_deny_self_decision.sql` and Phase 5.1 tests |

Phase 5.2 artifacts did not exist at baseline start.

---

## 2. Local toolchain

| Item | Value |
| --- | --- |
| Node | `v22.15.0` |
| npm | `10.9.2` |
| Vite | `8.3.8` |
| Nitro | `3.0.260603-beta` |
| TanStack React Start | `1.168.60` |
| `package.json` rolldown override | `1.2.1` |
| Vite declared rolldown range | `~1.2.18` |
| Installed rolldown | `1.2.1` |

The override mismatch is real. Previous phases did not prove it is the build-kill cause.

---

## 3. Production artifacts at baseline

| Artifact | Status |
| --- | --- |
| `.output/public` | Present, 140 files. Partial client emit. |
| `.output/server` | Absent |
| `.output/server/index.mjs` | Missing |
| `.output/nitro.json` | Absent |

Fail-closed assert remains: `npm run build` = `vite build && node scripts/assert-production-build.mjs`.

---

## 4. Known local blockers carried forward

1. Production `vite build` previously hard-terminated on this Windows host before Nitro emit. Exact actor unproven. 360 Total Security is a hypothesis only.
2. Agent-hosted shells previously returned fake exit 0 after ~40–55s.
3. Last completed counted Chromium suite: Phase 4.6, 156 discovered / 143 passed / 1 failed / 12 skipped. Logout failed because `<vite-error-overlay>` intercepted Sign out after Vite `read ECONNRESET`.
4. Phase 4.7 and Phase 5 Playwright smoke/full runs **NOT COMPLETED**.
5. Bundled Chromium previously missing `chrome_elf.dll` / `D3DCompiler_47.dll`. System Chrome was used with `PLAYWRIGHT_USE_SYSTEM_CHROME=1`.
6. `.env.e2e` absent. Specialty E2E remains credential-blocked.
7. Multiple leftover `node` processes were already running at baseline.

---

## 5. Preservation rules for this phase

- Do not modify, reorder, or delete migrations.
- Do not revert Phase 5.1 HR self-decision protection.
- Do not connect to remote databases.
- Do not claim production readiness from TypeScript or Vitest.
