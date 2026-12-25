# Phase 5.4 Architecture Audit

**Date:** 2026-12-25  
**Scope:** Existing TanStack Start application. No architecture replacement.  
**Evidence:** Source inspection of routes, server functions, env readers, HR, finance, and Phase 5.3 reports.

---

## 1. Runtime shape

- Vite plugin stack: Tailwind, TanStack Start (`server.entry: "server"`), Nitro, React.
- Server entry: [`src/server.ts`](../../../src/server.ts) wraps TanStack Start fetch, maps aborted requests to 499, and converts swallowed h3 JSON 500s to an HTML error page.
- CSRF middleware applies to server functions in [`src/start.ts`](../../../src/start.ts).
- Client data access goes through [`src/services/index.ts`](../../../src/services/index.ts) with Bearer auth headers.
- Live authorization uses JWT + `profiles` / matrix gates. Demo auth is development-only.

This architecture is retained.

---

## 2. Route ↔ server ↔ permission sketch

| Surface | Route | Server module | Gate |
| --- | --- | --- | --- |
| Public site / CMS | `/`, `/blog`, `/programs`, `/resources` | CMS / catalog handlers | Public |
| Sign-in | `/sign-in` | `portal-auth.ts` | Session establish |
| Admin HR | `/admin/hr` | `portal-hr.ts` | `hr_attendance` View/Edit/Approve |
| Staff HR | `/staff/hr` | same `HrModulePage` | Specialty `hr_attendance` |
| Admin / staff finance | `/admin/finance`, `/staff/finance` | `portal-intake.ts`, `portal-finance.ts` | `fees_payments`; signup queue Accounts-only |
| Banking desk | `/admin/banking`, `/staff/banking` | `portal-finance-desk.ts` | `banking_finance` |
| Student portal | `/student/*` | `portal-data.ts` + activation gate | Activated student |
| Front Desk / intake | `/staff/front-desk`, `/staff/register` | `portal-front-desk.ts`, `portal-intake.ts` | Front Desk registrar |

Student lifecycle remains Front Desk registration → Counsellor assessment → Signup fee verification → Admission handover → Applications → Offers/Visa → Student updates.

---

## 3. Data planes

- **Live:** `session.source === "supabase"` and Bearer JWT. HR/finance mutations require the live plane.
- **Demo:** empty HR lists and live-plane errors for finance queues. Demo auth is disabled in production builds.
- **Privileged Storage:** fee-proof upload/sign uses `createAdminSupabase()` on the server. Service role is not a `VITE_*` variable.

---

## 4. HR architecture

Shared UI: [`src/routes/admin/hr.tsx`](../../../src/routes/admin/hr.tsx).  
Handlers: [`src/server/portal-hr.ts`](../../../src/server/portal-hr.ts).  
Rules: [`src/lib/hr-rules.ts`](../../../src/lib/hr-rules.ts).

Completed at baseline:

- Employee create/edit, directory filters, attendance record/correct, leave submit/decide, self-approve deny.

Incomplete app surfaces:

- Daily attendance overview.
- Employee-scoped history UI.
- Designation search.
- Server attendance-status allowlist.
- Approved/rejected leave KPIs.

Live RLS migrations `20261224120000` and `20261224150000` stay unapplied. Owner apply remains **DEFERRED**.

---

## 5. Finance architecture

Signup and university ledgers stay separate.

| Ledger | Table / RPC | Decision owners |
| --- | --- | --- |
| Signup fee | `signup_fee_payments`, `verify_signup_fee_and_activate` | Accounts / Manager / Admin |
| University fees | `university_fee_obligations`, `verify_university_fee_obligation` | Accounts / Manager / Admin |
| Office ledger | finance desk entries | `banking_finance` |

Counsellors may request fee verification. They must not verify, waive, or reject fees. University reverse is not in the current schema.

Baseline residual defects:

- Intake note insert skipped `stripFeeProofMeta`.
- Signup verify accepted `unpaid` as well as `claimed`.
- Some money-path audits were fail-open after the row was written.
- Fees page lacked outstanding amounts and decision history.

---

## 6. Security boundaries preserved

- No service-role in client or `VITE_*`.
- No RLS weakening.
- Claimed is never treated as verified.
- Student portal activation still requires verified/waived signup fee.
- Admissions create still requires Edit.
- CSRF, abort 499 handling, and server-only service-role reads stay in place.

---

## 7. Duplication / non-goals

Fees & Payments is the verification desk. Banking & Finance remains the office ledger and student-balance overview. Phase 5.4 does not merge those desks, add payroll, or invent a university reverse API.
