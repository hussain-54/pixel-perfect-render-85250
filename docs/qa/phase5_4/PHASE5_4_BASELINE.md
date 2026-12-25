# Phase 5.4 Baseline

**Date:** 2026-12-25  
**Repository:** `hussain-54/pixel-perfect-render-85250`  
**Working tree at inspection:** `phase-5-3` at `4d986f75f6f37f645ce05f13e1392238bfaa5174`  
**Remote:** `origin/phase-5-3` matched that SHA. `origin/main` remained `69f6ced875091a6997010eed3f3c651d604abfa3`.  
**Production website:** `globalrootsconsultants.com`  
**Statuses:** PASS / FAIL / BLOCKED / NOT TESTED / NOT COMPLETED / DEFERRED

This baseline records the repository as inspected **before** Phase 5.4 product edits. Later reports record what changed.

---

## 1. Git state

| Item | Value |
| --- | --- |
| Local branch | `phase-5-3` tracking `origin/phase-5-3` |
| HEAD | `4d986f75f6f37f645ce05f13e1392238bfaa5174` |
| `origin/main` | `69f6ced875091a6997010eed3f3c651d604abfa3` |
| Vercel Production Branch | `main` (must stay untouched) |
| Phase 5.4 docs at inspection | Absent |
| Dirty leftover preserved | `.agents/skills/*`, `.cursor/rules/`, `ao-mockups.pdf`, `docs/qa/phase5_2/mode-a-stderr.txt`, `docs/qa/phase5_2/mode-a-stdout.txt` |

Unrelated dirty files were not reset, cleaned, stashed, or discarded.

Recent `phase-5-3` commits:

- `4d986f7` docs: add the report commit hash and later Ready Preview URL
- `d9d6af2` docs: record Phase 5.3 GitHub delivery and Vercel Preview evidence
- `c969d25` fix: accept Vercel Nitro output in the production artifact assert
- `80b24c6` fix: deliver Phase 5.3 portal gates, finance fail-closed checks, and public CMS corrections

---

## 2. Stack and scripts

| Item | Value |
| --- | --- |
| Framework | TanStack Start `1.168.60` + React 19.2 + TanStack Router `1.170.41` |
| Bundler | Vite `8.3.8` |
| Nitro | `3.0.260603-beta` |
| Node / npm at inspection | v22.15.0 / 10.9.2 |
| Build | `vite build && node scripts/assert-production-build.mjs` |
| `vercel.json` | `{ "framework": "tanstack-start" }` only |
| Rolldown override | `1.2.1` vs Vite `~1.2.18` — unchanged unless a build actually fails |
| `engines.node` at inspection | Absent |

Local artifact assert requires `.output/server/index.mjs`. Vercel artifact assert accepts a generated `.vercel/output` server function only when `VERCEL` is set.

---

## 3. Environment inventory (from `.env.example` and source)

Public / build-time:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_ENABLE_DEMO_AUTH` (ignored when `PROD`)

Server-only:

- `SUPABASE_SERVICE_ROLE_KEY` / alias `SUPABASE_SECRET_KEY`
- `SUPABASE_URL` / `SUPABASE_ANON_KEY` (optional server aliases)
- `APP_ORIGIN` / `SITE_URL` / `VITE_APP_ORIGIN`
- `TASK_AUTOMATION_CRON_SECRET` (optional)

Platform:

- `NODE_ENV`, `VERCEL`, `VERCEL_ENV`

No `.env` / `.env.local` values were opened or recorded. No production secrets were invented or rotated. `.env*` remain gitignored except `.env.example` and `.env.e2e.example`.

Live Vercel env values, Auth redirect allow-lists, and Preview runtime logs were **NOT TESTED** at baseline.

---

## 4. What already worked at baseline

- Portal authentication, role routing, student activation gates, and department desks from prior phases.
- HR employee upsert, attendance record/correct with duplicate prevention, leave submit/approve/reject/cancel, self-decision deny in app rules.
- Signup fee claim/verify queues, university fee kinds `application_fee` / `tuition` / `offer_deposit` / `visa_fee` / `other`, counsellor deny-verify, banking-desk draft/post/reverse.
- Phase 5.3 student activation, admissions `canCreate`, Front Desk note stripping on list/read paths, finance-desk audit throws, public CMS stats, dual artifact assert.

---

## 5. Demonstrated remaining gaps at baseline

### Vercel / runtime

- Fee-proof Storage failure fell back to `.data/` disk writes.
- Live document preview still issued process-memory grants that can land on a different isolate than consume.
- In-process 5-minute scheduler started from `src/server.ts` on every server boot, including Vercel.
- No `engines.node` pin.

### HR

- No daily attendance overview; dashboard KPIs used the last 200 attendance rows.
- Attendance/leave list APIs accepted `employeeId`; the HR page never passed it.
- Directory search covered name, code, and department, not designation.
- Attendance status was typed but not allowlisted in the server handler.
- Approved/rejected leave counts were not dashboard KPIs.
- Live leave RLS apply remained **DEFERRED**.

### Finance

- Intake registration inserted `signupFee.notes` without `stripFeeProofMeta`.
- Signup verify did not require `claimed` before `verify`.
- Signup claim, fee-request, and Front Desk reconcile audits were fail-open.
- Fees & Payments showed status tabs, not decision remarks/history.
- Outstanding amounts lived on Banking & Finance; Fees & Payments showed counts and verified cash, not outstanding amounts.
- No university fee reverse API existed.

---

## 6. Phase 5.3 carry-forward blockers

| Item | Status at baseline |
| --- | --- |
| Counted Chromium suite | **NOT COMPLETED** (host runner death) |
| Specialty authenticated E2E | **BLOCKED** (`.env.e2e` absent) |
| Password recovery inbox | **BLOCKED** |
| Firefox / WebKit | **NOT TESTED** |
| Live JWT / RLS / RPC | **NOT TESTED** |
| Staging SQL apply | **DEFERRED** |
| Interactive Preview browsing | **BLOCKED** by Deployment Protection SSO |
| Preview runtime logs | **NOT COMPLETED** (0 records in Phase 5.3) |

Production `main`, Production deploy, and Production database remained untouched during this inspection.
