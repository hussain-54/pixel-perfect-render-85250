# GlobalRoots — Finance and HR Completion Report

**Date:** 2026-12-23  
**Scope:** Complete and modernize Finance and HR using verified existing tables, RPCs, and permission gates.  
**Constraints honoured:** no mock employees or transactions, no RLS weakening, no service-role in the browser, no commit/push/deploy, no production SQL apply.

Audit baseline: [`FINANCE_HR_AUDIT.md`](./FINANCE_HR_AUDIT.md).

---

## 1. Existing Finance capabilities discovered

Finance is two live desks. They remain separate.

| Surface | Routes | Server | Tables / RPC |
| --- | --- | --- | --- |
| Fees & Payments | `/admin/finance`, `/staff/finance` | `portal-intake.ts`, `portal-finance.ts` | `signup_fee_payments`, `university_fee_obligations`, `counselling_fee_verification_requests`; signup verify RPC `verify_signup_fee_and_activate` |
| Banking & Finance | `/admin/banking`, `/staff/banking` | `portal-finance-desk.ts` | `finance_desk_entries`, `finance_desk_audits` |

Already live before this pass:

- Signup voucher, claim, proof preview, Accounts verify / waive / reject. Claimed is never treated as verified.
- University create / claim / verify-waive-reject.
- Office ledger draft → post → reverse.
- Module report aggregates from existing queues.

Not in schema: refunds, student self-pay, post-verify fee reversal, double-entry GL, FBR filing. Expenses stay in Ops (`ops_expenses`).

## 2. Finance features completed

Backend, existing contracts only:

- University verify now requires `fees_payments` Edit plus `canVerifyUniversityFeePayment`.
- Verify / reject still require `claimed`. Waive / reject notes of at least 3 characters are enforced server-side.
- University UPDATE includes `.eq("status", existing.status)` and returns 409 on a concurrent decision.
- University queue accepts student, kind, status, due-date, reference, and search filters. Demo / non-Supabase planes stay empty.
- Student search picker uses live student rows. Claim uses a queue obligation select instead of a raw UUID paste.
- Signup and university CSV / Excel export reuse `src/lib/export-formats.ts`. Signup export stays behind Accounts verify permission. University export stays behind `fees_payments` View.
- Desk post UPDATE requires `status = draft`. Reverse UPDATE requires `status = posted`. Concurrent attempts return 409.

UI:

- Fees & Payments keeps FilterToolbar, status tabs, search, export, loading / empty / error copy.
- University verify / reject buttons appear only for `claimed` rows.
- FinanceDesk post / reverse use in-app confirmation and a reverse-reason field. `window.prompt` is gone.
- Statements KPIs come from snapshot data. FBR remains **not connected**. `salaryPayable` remains `0` because payroll is not in schema.

Not implemented, documented only: refunds, student self-pay, post-verify reversal, GL, FBR.

## 3. Existing HR capabilities discovered

HR is Milestone 3 only. Shared page: `HrModulePage` at `/admin/hr` and `/staff/hr`. Server: `portal-hr.ts`.

Tables: `hr_employees`, `hr_attendance_records`, `hr_leave_requests`, `hr_attendance_corrections`.

List APIs already existed. The page previously did not use leave history, overlap checks, or permission-gated leave controls.

Not in schema: payroll, salary, recruitment, onboarding, HR documents / policies, clock-in, leave accrual.

## 4. HR features completed

Backend:

- Leave submit / decide call `requireHrView`. Owner-or-mutate submit and level-3 decide stay in place.
- Overlapping pending / approved leave for the same employee is rejected from existing `hr_leave_requests` rows.
- Terminated employees cannot submit leave.
- Optional `profile_id` must resolve to a staff profile, not a student.
- View-only callers do not receive other employees’ `profileId`.
- Leave decide UPDATE requires `status = pending`. Reject notes need at least 3 characters.
- Dashboard restore sets `on_leave` back to `active` when no approved leave covers today. No fabricated attendance row is written.
- Attendance correction history is readable through `portalListHrAttendanceCorrections`.

UI:

- KPI cards use live dashboard counts. Empty M3 tables render as zeros, not invented staff.
- Directory search / filter and a detail panel of existing fields.
- Attendance uses an employee picker. Corrections start from a history row.
- Leave shows pending queue plus history, approve / reject with reason, and cancel where the API allows it.
- Submit / decide / mutate controls disable when `canMutate` / `canDecide` is false.
- No payroll, recruitment, or document tabs.

## 5. Files changed

**Audit / report**

- `FINANCE_HR_AUDIT.md`
- `FINANCE_HR_COMPLETION_REPORT.md`

**Finance**

- `src/lib/university-fee-auth.ts`
- `src/lib/university-fee-queue.ts`
- `src/lib/finance-desk.ts`
- `src/server/portal-finance.ts`
- `src/server/portal-finance-desk.ts`
- `src/routes/admin/finance.tsx`
- `src/components/portal/FinanceDesk.tsx`

**HR**

- `src/lib/hr-rules.ts`
- `src/server/portal-hr.ts`
- `src/routes/admin/hr.tsx`
- `src/services/index.ts`

**Tests / visual evidence**

- `src/lib/finance-hr-completion.test.ts`
- `docs/qa/frontend-visual/finance-hr/{finance,banking,hr}-{360,390,768,1366,1440,1920}.png`

## 6. Database objects reused

- `signup_fee_payments`
- `university_fee_obligations`
- `counselling_fee_verification_requests`
- RPC `verify_signup_fee_and_activate`
- `finance_desk_entries`
- `finance_desk_audits`
- `hr_employees`
- `hr_attendance_records`
- `hr_leave_requests`
- `hr_attendance_corrections`
- Existing permission helpers: `requireModulePermission`, `can_access_hr`, `can_mutate_hr`, `fees_payments`, `banking_finance`, `hr_attendance`

No new tables were created. Remote apply of fee / desk / HR SQL on `gjasuvlqfofpvrqvvnyz` remains unconfirmed in [`docs/database/README.md`](./docs/database/README.md). Local files do not prove live RLS.

## 7. Proposed migrations or policy changes — not executed

Owner apply only. App work does not depend on these files being applied.

### 7.1 University fee verify concurrency / RPC

```sql
-- Proposed, not applied.
-- Convert university verify/waive/reject to a SECURITY DEFINER RPC that:
-- 1. checks Accounts/Admin,
-- 2. requires claimed for verify/reject,
-- 3. updates only WHERE id = $id AND status = $expected,
-- 4. writes an audit row.
-- Until then the app uses JWT UPDATE + status predicate.
```

### 7.2 Finance desk RLS aligned to `banking_finance`

Current foundation policy hardcodes `accounts_banking_finance | manager | admin`. Proposed change: read the same module matrix used by the server (`banking_finance`) instead of a hardcoded role list. Do not broaden grants.

### 7.3 Leave UPDATE tightening

Current `hr_leave_update` lets an owner update a pending row, and `WITH CHECK` does not keep status `pending`. Direct PostgREST can self-approve.

```sql
-- Proposed, not applied.
drop policy if exists hr_leave_update on public.hr_leave_requests;
create policy hr_leave_update on public.hr_leave_requests
  for update to authenticated
  using (
    public.can_mutate_hr()
    or (public.is_own_hr_employee(employee_id) and status = 'pending')
  )
  with check (
    public.can_mutate_hr()
    or (
      public.is_own_hr_employee(employee_id)
      and status in ('pending', 'cancelled')
    )
  );
```

Also proposed: split `can_access_hr()` (view) from `can_mutate_hr()` (write). Today they are the same predicate.

### 7.4 Out of scope until schema is approved

Payroll / payslips, refunds, recruitment, HR documents, leave balances, student self-pay. Each needs new tables and owner-approved RLS. None were invented in UI.

## 8. Security and permission verification

Verified in code and Vitest, not by live specialty E2E:

- Counsellor default matrix: `fees_payments` View, not Full / Approve. University verify denied for counsellor and Front Desk.
- Signup export uses Accounts verify permission, not generic View.
- University queue / export use `fees_payments` View. Verify uses Edit plus Accounts / Admin gate.
- Students cannot view `hr_attendance` or `banking_finance`.
- Counsellor HR View may remain; HR mutate stays denied.
- Demo plane returns empty queues and honest live-data-plane errors. Claimed is not shown as verified.
- Exports and proof URLs use the same gates as the queues.

Residual security blockers:

- `hr_leave_update` still allows owner PostgREST self-approve until owner SQL is applied. The app is the intended write path; PostgREST remains a residual path.
- Finance desk RLS is hardcoded to business roles and does not read the permission matrix.
- University verify is still a JWT table UPDATE, not an RPC.
- Live RLS on `gjasuvlqfofpvrqvvnyz` is unverified from this workspace.

## 9. Test results with exact pass/fail/skip counts

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** (exit 0) |
| `npm test` | **PASS** — 122 files, **663 passed / 0 failed** |
| `npm run lint` | **PASS** (exit 0) after removing temporary QA helper scripts |
| `npm run build` | **INCOMPLETE for production** — exit 0; `.output/public` present; `.output/server/index.mjs` **absent** |
| `npx playwright test --project=chromium` | **NOT COUNTED this pass** |

Playwright notes:

- Mode A server responded on `http://127.0.0.1:3000/sign-in` with HTTP 200.
- Installed Chromium at `%LOCALAPPDATA%\ms-playwright` launched headless and loaded `/sign-in`.
- Full-suite attempts in this session were interrupted before a list reporter summary. Stdout was empty or runs died around 35–70s.
- HTML reports that showed **156 skipped / 0 expected** or **16 skipped / 0 expected** with near-zero durations are discarded. They are not a pass.
- Specialty authenticated E2E stayed skipped without `E2E_ACC_*` / `E2E_HR_*`. Those smokes are **not** claimed as passed.
- Historical Phase 4.5 Chromium baseline **144 ok / 0 failed / 12 skipped** is **not** re-certified by this Finance / HR pass.

Targeted Vitest added in `src/lib/finance-hr-completion.test.ts` (8 tests): university notes and transitions, counsellor / Front Desk verify denial, export row mapping, desk post / reverse guards, leave overlap, terminated submit block, staff profile links, leave restore, counsellor HR mutate denial.

## 10. Screenshots of important desktop and mobile screens

Captured under `docs/qa/frontend-visual/finance-hr/` at 360 / 390 / 768 / 1366 / 1440 / 1920:

- Fees & Payments: `finance-*.png`
- Banking & Finance: `banking-*.png`
- HR & Attendance: `hr-*.png`

Demo admin visual check:

- Signup queue shows the live-data-plane error, not an empty mock ledger.
- Banking statements show zeros plus the live-data-plane note. FBR stays not connected.
- HR shows empty M3 counts and real create / attendance forms. No payroll / recruitment / document tabs.

KPI filters remain currency-separated with no FX conversion.

## 11. Remaining blockers

1. Chromium Playwright was not successfully counted in this pass.
2. Production build still lacks `.output/server/index.mjs`.
3. Owner SQL apply for fee, desk, and HR migrations is unconfirmed.
4. HR leave RLS self-approve remains possible through PostgREST until proposed policy SQL is applied.
5. University verify is not yet an RPC.
6. Finance desk RLS is not matrix-aligned.
7. Refunds, payroll, recruitment, HR documents, leave balances, and student self-pay have no schema.
8. Specialty Accounts / HR authenticated E2E needs owner credentials.
9. HR employee form still accepts an optional profile UUID and an optional existing employee ID; attendance recording uses a picker.
10. Dashboard attendance summaries still use recent rows, not a dedicated today board.

## 12. Production-readiness verdict for Finance

**CONDITIONAL GO** for the existing two-desk operation: signup verify RPC, university claim / verify, and desk post / reverse remain live and permission-gated in app code.

Conditions:

- Remote RLS / RPC apply is confirmed by the owner.
- Refunds, GL, and FBR stay listed limitations.
- Live concurrent verify / post should be rechecked on staging after SQL apply.

**NO-GO** for production deploy of Finance as a complete ERP. Missing refunds / GL are out of scope, and live RLS is unverified.

## 13. Production-readiness verdict for HR

**CONDITIONAL GO** for employees, attendance, and leave on Milestone 3 tables.

Payroll, recruitment, and documents are out of scope, not fake-complete.

HR security stays **CONDITIONAL**: app handlers gate view / mutate / decide, but `hr_leave_update` still permits owner self-approve through PostgREST until the proposed policy is applied. If this environment treats PostgREST as a reachable write path, treat that residual as a security blocker before production HR use.

## 14. Overall platform regression verdict

**CONDITIONAL GO** for local static quality: TypeScript, Vitest **663 / 663**, and lint stayed green. Demo Finance / HR screens render honest empty or live-plane states.

**NO-GO** for production deploy while:

- Chromium Playwright was not re-counted in this pass,
- `.output/server/index.mjs` is absent,
- owner SQL / RLS apply is unconfirmed.

No commit, push, deploy, or production migration was performed.
