# Phase 5.8 Security Review

**Date:** 2026-12-26  
**Live JWT/RLS execution:** BLOCKED — SUPABASE

This is a code-level review. Local tests do not prove Production or Preview RLS.

---

## Authorization posture

| Requirement | Status | Evidence |
| --- | --- | --- |
| Server authorization remains authoritative | PASS | Existing `requireTrustedSession`, role checks, and module permissions were not weakened. |
| UI visibility matches permission checks | PASS | HR approve/reject still requires `canDecideLeave` and hides self-decision. Finance verification remains Accounts-only. |
| No permission granted just to enable a button | PASS | No role matrix expansion in this phase. |
| Direct route navigation | PASS in demo E2E when executed | Existing security suite covers unauthenticated and cross-portal redirects. Live IDOR **BLOCKED — SUPABASE**. |
| Student ownership and staff visibility | PASS in code | Document lists still scope by session. Profile load still uses `getStudentProfile`. Appointment history reuses `getAppointments`, which asserts student visibility. |
| Financial proof metadata | PASS in code | This phase did not expose proof storage paths. Live proof access **BLOCKED — SUPABASE**. |
| Fail-closed behaviour | PASS | Demo live-plane mutations still throw. Missing backend config is not replaced with demo success. |
| RLS / security policies | NOT APPLICABLE | No policy or migration changes. |

---

## Role notes

| Role | Code-level result |
| --- | --- |
| Front Desk | Registration remains live-plane and proof-gated. Demo has no Front Desk account. Live desk **BLOCKED — SUPABASE**. |
| Counsellor | Student workspace, documents, appointments, tasks unchanged in permission. Appointment history uses the existing appointments read API. |
| Admission Team | Existing handover permissions unchanged. Live login **BLOCKED — SUPABASE**. |
| Accounts & Finance | Claimed ≠ verified. Demo queues fail closed. |
| HR | Employees cannot approve their own leave or decide another employee’s leave. HR/managers can decide pending leave. |
| Office Operations | No new operations grants. |
| Manager | Existing manager leave/HR rules unchanged. |
| Admin | Admin documents now use the same authorized queue as staff, with profile links to `/admin/students/$studentId`. |
| Student | Document lists strip storage paths. Students still cannot open staff/admin portals in the existing security tests. |
| Digital Manager | Phase 5.7 least privilege retained: marketing Full, students View only. |

---

## Storage and secrets

- Browser document payloads omit `storagePath` and `storageBucket`.
- Preview still depends on authorized short-lived grants.
- No public permanent document URLs were added.
- No new secrets were introduced.
- `TASK_AUTOMATION_CRON_SECRET` remains server-only. No public cron route was added.

---

## Tests

| Check | Status |
| --- | --- |
| HR leave decision unit checks | PASS |
| Document storage stripping unit/source checks | PASS |
| Existing security regression unit files | PASS in the full Vitest run |
| `e2e/security/access.spec.ts` | See `test-results.md` |
| Live RLS matrix | BLOCKED — SUPABASE |
| Live Storage signed URL | BLOCKED — SUPABASE |
