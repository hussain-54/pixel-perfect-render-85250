# Phase 5.4 HR Completion

**Date:** 2026-12-25  
**Surfaces:** `/admin/hr`, `/staff/hr` via shared `HrModulePage`  
**Data:** live `hr_employees`, `hr_attendance_records`, `hr_leave_requests`. Demo sessions still return empty lists.

Statuses: PASS / FAIL / BLOCKED / NOT TESTED / NOT COMPLETED / DEFERRED

---

## Already implemented at baseline

- Employee create/edit, directory, department/status filters
- Attendance record/correct with duplicate prevention
- Leave submit, pending queue, approve/reject/cancel
- Self-approve and self-reject denied in app rules and UI
- Demo plane returns empty HR data, not mock employees

## Completed in Phase 5.4

| Item | Result |
| --- | --- |
| Daily attendance overview from real `hr_attendance_records` for today | Implemented |
| Unmarked employees shown as Unmarked, not fabricated Absent | Implemented |
| Employee panel loads that employee’s attendance and leave through existing `employeeId` filters | Implemented |
| Directory search includes designation (`jobTitle`) | Implemented |
| Server allowlist `present\|absent\|late\|leave\|holiday` before record/correct | Implemented |
| Dashboard KPIs for pending, approved, and rejected leave from live rows | Implemented |
| Self-decision deny preserved | PASS (source + existing tests) |
| Vitest for status allowlist, designation search, daily overview | PASS |

## Still not live-verified

| Item | Status |
| --- | --- |
| Live HR CRUD against staging JWT/RLS | **NOT TESTED** |
| Apply `20261224120000` / `20261224150000` | **DEFERRED** |
| Authenticated specialty HR E2E | **BLOCKED** (`.env.e2e` absent) |
| Interactive Preview `/admin/hr` and `/staff/hr` | **BLOCKED** by Vercel SSO |
| Preview unauthenticated `/admin/hr` | Authenticated `vercel curl` returned 307 to `/sign-in?redirect=%2Fadmin%2Fdashboard` |

Local Mode A `/admin/hr` on a demo admin session showed the new KPI cards, Today attendance empty state, and designation search placeholder. Demo HR figures stayed empty rather than fabricated.
