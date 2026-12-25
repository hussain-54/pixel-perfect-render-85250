# Phase 5.4 Finance Completion

**Date:** 2026-12-25  
**Surfaces:** `/admin/finance`, `/staff/finance`  
**Ledgers remain separate:** signup fees vs university kinds `application_fee`, `tuition`, `offer_deposit`, `visa_fee`, `other`.

Statuses: PASS / FAIL / BLOCKED / NOT TESTED / NOT COMPLETED / DEFERRED

---

## Already implemented at baseline

- Front Desk claim/proof, Accounts verify/reject/waive queue
- Claimed is never treated as verified
- Counsellor cannot verify signup or university fees on the server
- University create/claim/verify and banking-desk draft/post/reverse
- Proof metadata stripped on several read/list paths

## Completed in Phase 5.4

| Item | Result |
| --- | --- |
| Strip `[FEE_PROOF_META]` on intake registration insert | Implemented |
| Signup **verify** requires `claimed` | Implemented |
| Existing Accounts waive/reject of unpaid remains allowed | Preserved |
| Fail closed when signup claim, fee-request, or Front Desk reconcile audit writes fail | Implemented |
| Outstanding signup/university amounts from authorized live rows | Implemented |
| Decision remarks and audit-event history on Fees & Payments | Implemented |
| University mutate buttons require `fees_payments` Edit | Implemented |
| University reverse | Out of scope — no current reverse API |
| Desk draft/post/reverse fail-closed throws from Phase 5.3 | Preserved |

## Still not live-verified

| Item | Status |
| --- | --- |
| Live fee verify/claim against staging JWT/RLS/RPC | **NOT TESTED** |
| Remote apply of fee RPCs/migrations | **DEFERRED** |
| Authenticated Accounts E2E | **BLOCKED** (`.env.e2e` absent) |
| Interactive Preview `/admin/finance` and `/staff/finance` | **BLOCKED** by Vercel SSO |
| Preview unauthenticated `/admin/finance` | Authenticated `vercel curl` returned 307 to `/sign-in?redirect=%2Fadmin%2Fdashboard` |

Local Mode A `/admin/finance` on a demo admin session showed Signup outstanding, honest live-plane error for the signup queue, and University outstanding on the separate ledger tab. Demo figures were not fabricated as verified cash.
