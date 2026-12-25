# Phase 5.4 Vercel Compatibility

**Date:** 2026-12-25  
**Baseline branch:** `phase-5-3` at `4d986f7`  
**Framework hint:** [`vercel.json`](../../../vercel.json) `"framework": "tanstack-start"`

This document records the compatibility audit. Implementation changes are listed in the changelog after they land.

---

## 1. Build and framework

| Check | Baseline |
| --- | --- |
| TanStack Start + Nitro Vite plugins | Present in [`vite.config.ts`](../../../vite.config.ts) |
| Custom long-running Node server | None. Build emits Nitro output. |
| Local artifact assert | `.output/server/index.mjs` |
| Vercel artifact assert | `.vercel/output/nitro.json` plus a generated server function, only when `VERCEL` is set |
| First Phase 5.3 Preview failure | Assert required `.output` while Nitro emitted `.vercel/output` |
| Follow-up `c969d25` | Dual assert kept fail-closed |
| Rolldown pin | Left unchanged; no reproduced build failure at baseline |
| `engines.node` | Absent. TanStack Start expects a current Node 22 line (`>=22.12.0`) |

Do not bypass artifact validation to get a green deployment.

---

## 2. Serverless / runtime risks at baseline

| Risk | Evidence | Baseline impact |
| --- | --- | --- |
| Disk blob fallback | [`src/server/document-blob-store.ts`](../../../src/server/document-blob-store.ts), fee-proof catch in [`src/server/portal-intake.ts`](../../../src/server/portal-intake.ts) | `.data/` is not durable on Vercel |
| In-memory preview grants | [`src/data/document-reviews.ts`](../../../src/data/document-reviews.ts) | Issue and consume can hit different isolates |
| In-process scheduler | [`src/server.ts`](../../../src/server.ts) + [`src/server/task-automation-scheduler.ts`](../../../src/server/task-automation-scheduler.ts) | `setInterval` is not a serverless worker |
| External cron | `portalRunTaskAutomation` exists; `vercel.json` has no cron | Production cron is out of scope for this phase |
| CSRF vs origin-less cron | Server-fn CSRF requires same-origin fetch metadata | External cron POSTs need a later owner design if Production cron is added |

Live student document upload already used Supabase Storage and failed closed on Storage error. Demo uploads used disk. Fee-proof live upload still fell through to disk when Storage failed.

Client preview already prefers a signed URL when issued. The remaining live defect was depending on a process-memory grant when the signed URL was missing, plus a disk read fallback.

---

## 3. Intended Phase 5.4 runtime changes

These are the approved corrections. Status after implementation belongs in the changelog and final report.

1. Keep the dual artifact assert. Do not write fake server files.
2. On live/Vercel fee-proof and document storage, fail closed if Supabase Storage is unavailable. Keep `.data/` for local/demo only.
3. For live document preview, prefer the Storage signed URL and stop depending on process-memory grants across isolates. Keep in-memory grants for the local demo plane.
4. Skip the in-process scheduler when `VERCEL` is set. Keep `portalRunTaskAutomation` and `TASK_AUTOMATION_CRON_SECRET`. Do not add a Production cron in `vercel.json` in this phase.
5. Add `engines.node` `>=22.12.0`.
6. Confirm CSRF, abort 499 handling, and server-only service-role reads stay intact.
7. Do not disable Deployment Protection. Do not invent or rotate secrets.

---

## 4. Environment separation

| Class | Variables | Notes |
| --- | --- | --- |
| Public client | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Inlined at build time |
| Server-only | `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY`, optional `TASK_AUTOMATION_CRON_SECRET`, `APP_ORIGIN` | Never `VITE_*` |
| Platform | `VERCEL`, `VERCEL_ENV`, `NODE_ENV` | Cookie `secure` and artifact assert |

`.env` files stay uncommitted. Live Vercel env values remain **NOT TESTED** until Preview/Production dashboards are inspected by an owner. Phase 5.4 does not modify Production secrets.

---

## 5. Database and auth on Vercel

- Live handlers use request-scoped JWT Supabase clients, not a persistent process connection pool in app code.
- Session cookie `gr_portal_session` is httpOnly, SameSite=Lax, and `secure` on Vercel/production.
- Live data authorization still requires Bearer JWT; the unsigned cookie is not treated as live proof.
- Demo auth remains off in production builds.

Live JWT/RLS/RPC checks stay **NOT TESTED** unless performed with authorized staging access.

---

## 6. Previous Preview evidence

From Phase 5.3:

| Item | Result |
| --- | --- |
| Failed Preview | `80b24c6` — artifact assert expected `.output` |
| Later Ready Previews | `phase-5-3` after `c969d25` |
| Interactive browsing | **BLOCKED** by Deployment Protection SSO |
| Unauthenticated probes | Vercel login HTML |
| Authenticated `vercel curl` | Reached real app HTML on later Previews |

Phase 5.4 Preview must belong to branch `phase-5-4` and the pushed commit. Production `main` stays untouched.

---

## 7. Phase 5.4 implementation and Preview result

| Check | Result |
| --- | --- |
| Dual artifact assert | Kept fail-closed |
| Live Storage fail-closed | Implemented for fee-proof upload/preview |
| Local disk blobs | Allowed only when `VERCEL` is unset |
| Live document preview grants | Live fetch now requires a signed URL; demo grants remain |
| In-process scheduler on Vercel | Skipped |
| `engines.node` | `>=22.12.0` |
| Production cron in `vercel.json` | Not added |
| Deployment Protection | Left enabled |
| Preview for `787f73b` | **PASS** Ready — `dpl_B4SeWYSy8RCz6kGFf955DpQzorN9` |
| Later Preview for `d281418` | **PASS** Ready — `dpl_D7tS1YSnYSBxe6uVPhbXiknjacQh` |
| Interactive Preview | **BLOCKED** by SSO |
| `vercel env ls preview` | No Preview variables listed |
| Production env names | `SUPABASE_SECRET_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |
| Secret values | Not opened or rotated |
| Live JWT/RLS on Preview | **NOT TESTED** |
