# Phase 5.4 Changelog

**Date:** 2026-12-25  
**Branch:** `phase-5-4` from `phase-5-3` at `4d986f7`

## Vercel / runtime

- Live and Vercel fee-proof upload/preview now fail closed when Supabase Storage is unavailable. `.data/` disk blobs remain local/demo only and are refused when `VERCEL` is set.
- Live document preview requires a Storage signed URL and no longer depends on process-memory grants across isolates. Demo preview still uses in-memory grants and local disk.
- In-process task scheduler is skipped when `VERCEL` is set. `portalRunTaskAutomation` remains. No Production cron was added.
- `package.json` now pins `engines.node` to `>=22.12.0`.
- Dual artifact assert is unchanged: local `.output/server/index.mjs`, Vercel `.vercel/output` only when `VERCEL` is set.

## HR

- Today attendance board and today/pending/approved/rejected KPIs
- Employee-scoped attendance and leave history
- Designation search
- Server attendance-status allowlist

## Finance

- Intake registration strips fee-proof metadata
- Signup verify is claimed-only
- Signup claim, fee-request, and Front Desk reconcile audits fail closed
- Outstanding amounts and decision history on Fees & Payments
- University create/claim controls hidden unless the session can edit `fees_payments`
- Demo finance KPI cards show `—` when the live-plane queue errors, instead of fabricated zeros

## Tests

- `src/lib/phase54-regression.test.ts`
- Extended `hr-rules` and signup-fee ledger tests

## Delivery

- Branch `phase-5-4` was created from `phase-5-3` `4d986f7` and pushed without touching `main`.
- Product commit `787f73b` produced Ready Preview `dpl_B4SeWYSy8RCz6kGFf955DpQzorN9`.
- Report commit `d281418` produced later Ready Preview `dpl_D7tS1YSnYSBxe6uVPhbXiknjacQh`.
- Production remained `69f6ced` / `dpl_2r26hfqsANVorkzDAzDsJR4VRcaR`.

## Not changed

- Production `main`
- Remote SQL / migrations
- Rolldown pin
- Deployment Protection
- Department routing and student lifecycle gates from Phase 5.3
- Vercel environment variable values and assignments
