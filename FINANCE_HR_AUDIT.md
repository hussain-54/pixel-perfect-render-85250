# GlobalRoots — Finance and HR Audit

**Date:** 2026-12-23  
**Scope:** Repository inspection only. Local migration files do not prove remote apply.  
**Constraint:** No schema invention. Missing capabilities are listed as blockers, not filled with mock data.

## Finance

GlobalRoots Finance is two desks. They must stay separate.

| Surface | Route | Server | Data |
| --- | --- | --- | --- |
| Fees & Payments | `/admin/finance`, `/staff/finance` | `portal-intake.ts` signup queue/verify; `portal-finance.ts` university obligations | `signup_fee_payments`, `university_fee_obligations`, `counselling_fee_verification_requests` |
| Banking & Finance | `/admin/banking`, `/staff/banking` | `portal-finance-desk.ts` | `finance_desk_entries`, `finance_desk_audits`; fee receivables from the two fee tables |

### Implemented

- Signup voucher, claim, proof preview, Accounts verify/waive/reject via `verify_signup_fee_and_activate`. Claimed is never treated as verified.
- University create / claim / verify-waive-reject. Verify/reject require `claimed`.
- Front Desk coordination of counselling fee-verification requests.
- Office ledger draft → post → reverse with `banking_finance` server gates.
- Signup queue search, status tabs, pagination.
- Module reports finance aggregates.

### Partial

- University queue is limited to 100 rows, default `due`+`claimed`, with little search.
- University create/claim still accept raw UUIDs.
- University verify is a JWT table UPDATE, not an RPC. Verify path did not call `requireModulePermission`.
- Desk post/reverse check status in app code, then UPDATE without a status predicate.
- Desk `salaryPayable` is hardcoded `0`. FBR connections are hardcoded false.
- No fee-ledger CSV export. Reports export aggregates only.

### Missing (no schema)

- Refunds
- Student self-pay
- Post-verify fee reversal
- Double-entry GL / bank reconciliation
- Accounts mutation of `ops_expenses` (Ops module)

### Security notes

- Signup verification is the stronger path (SECURITY DEFINER RPC + SoD).
- University verify relies on app gates + RLS `can_access_student`.
- Finance desk RLS is hardcoded to `accounts_banking_finance|manager|admin` and does not read the permission matrix.
- Remote apply of fee/desk SQL is unconfirmed.

## HR

HR is Milestone 3: employees, attendance, leave. Shared UI: `HrModulePage` at `/admin/hr` and `/staff/hr`. Server: `portal-hr.ts`.

### Implemented

- Employee create/update, attendance record/correct, leave submit/approve/reject.
- JWT data plane, no service role.
- `hr_system` specialty landing `/staff/hr`.
- Rules tests in `hr-rules.test.ts`.

### Partial

- Dashboard attendance summaries use the last 200 rows, not a dated “today” board.
- List APIs `portalListHrLeave` and `portalListHrAttendance` exist; the page does not use leave history.
- Corrections UI still accepts a pasted attendance UUID, though history rows can fill it.
- Leave submit controls are enabled for view-only users.
- Leave submit/decide skip `requireHrView`.
- No overlap check, no terminated-employee leave block.
- `profileId` is returned for every visible employee.
- Profile link is not checked to be a staff profile.

### Missing (no schema)

- Payroll, salary, payslips
- Recruitment / onboarding
- HR documents / policies
- Clock-in / shifts
- Leave balances / accrual

### Security notes

- `hr_leave_update` lets an owner update a pending row; `with check` does not keep status `pending`. Direct PostgREST can self-approve until owner SQL is applied.
- `can_access_hr()` and `can_mutate_hr()` are the same predicate.
- Matrix HR View on many desks does not match RLS limited to HR/manager/admin.
- Creating a staff login does not create `hr_employees`. Terminating an employee does not disable Auth.

## Implementation boundary

Complete only workflows backed by the tables above. Propose, do not apply, SQL for university verify concurrency/RPC, desk RLS matrix alignment, and leave UPDATE tightening.
