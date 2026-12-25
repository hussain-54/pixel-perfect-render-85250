# Phase 5.5 Baseline

**Date:** 2026-12-26  
**Repository:** `hussain-54/pixel-perfect-render-85250`  
**Working tree at inspection:** local `phase-5-5` created from verified `phase-5-4` at `6c1fb417f00a23d146c7374ca5e28fa4012b1360`  
**Remote at inspection:** `origin/phase-5-4` matched that SHA. `origin/phase-5-5` did not exist. `origin/main` remained `69f6ced875091a6997010eed3f3c651d604abfa3`.  
**Production website:** `https://www.globalrootsconsultants.com/`  
**Statuses:** PASS / FAIL / BLOCKED / NOT TESTED / NOT COMPLETED / DEFERRED

This baseline records the repository as inspected **before** Phase 5.5 product edits. Later reports record what changed.

---

## 1. Git state

| Item | Value |
| --- | --- |
| Local branch | `phase-5-5` at `6c1fb417f00a23d146c7374ca5e28fa4012b1360` |
| Source | `phase-5-4` / `origin/phase-5-4` |
| `origin/main` | `69f6ced875091a6997010eed3f3c651d604abfa3` |
| Vercel Production Branch | `main` (must stay untouched) |
| Phase 5.5 docs at inspection | Absent |
| Dirty leftover preserved | `.agents/skills/*`, `.cursor/rules/`, `ao-mockups.pdf`, `docs/qa/phase5_2/mode-a-stderr.txt`, `docs/qa/phase5_2/mode-a-stdout.txt`, untracked Phase 5.4 helper logs/scripts |

Unrelated dirty files were not reset, cleaned, stashed, or discarded.

Recent `phase-5-4` commits:

- `6c1fb41` docs: add the report commit hash and later Ready Preview URL
- `d281418` docs: record Phase 5.4 GitHub delivery and Vercel Preview evidence
- `787f73b` fix: harden Vercel runtime and complete Phase 5.4 HR and Finance gaps

---

## 2. Phase 5.4 delivery still in place

| Item | Evidence |
| --- | --- |
| Ready Preview for `6c1fb41` | `dpl_Dp99am8QSyJ8nRysSeD6Ed5Rizxn` / `https://pixel-perfect-render-85250-b9ls6brcz-hussain-54s-projects.vercel.app` |
| Git alias | `https://pixel-perfect-render-85250-git-phase-5-4-hussain-54s-projects.vercel.app` |
| Inspect JSON SHA | Deployment inspect payload did not include the GitHub commit SHA |
| Production current | `https://pixel-perfect-render-85250-4i4q8nksa-hussain-54s-projects.vercel.app` from `main` |
| Framework | TanStack Start; Node 24.x on Vercel |
| Custom domain | `https://www.globalrootsconsultants.com/` returned 200; apex `globalrootsconsultants.com` 308s to www |

Phase 5.4 reports remain under `docs/qa/phase5_4/`. Production readiness at the end of 5.4 was **NO-GO**.

---

## 3. Stack and scripts

| Item | Value |
| --- | --- |
| Framework | TanStack Start `1.168.60` + React 19.2 + TanStack Router `1.170.41` |
| Bundler | Vite `8.3.8` |
| Nitro | `3.0.260603-beta` |
| Build | `vite build && node scripts/assert-production-build.mjs` |
| `vercel.json` | `{ "framework": "tanstack-start" }` |
| Demo auth | Development-only; production builds disable demo accounts |

---

## 4. What Phase 5.5 was asked to verify

Preview environment configuration, Deployment Protection, authenticated portal/HR/Finance/document/lifecycle flows, public pages, honest quality gates, and `phase-5-5` delivery without touching `main` or Production.

Live Preview authentication cannot be claimed until isolated Preview credentials exist and an authorized tester can pass Deployment Protection without disabling it.
