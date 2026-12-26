# Phase 5.7 Security and Authorization Report

**Date:** 2026-12-26  
**Live JWT/RLS execution:** BLOCKED

This report records intended server authorization. Local tests do not prove Production or Preview RLS.

---

## Authorization changes

| Area | Control kept or added |
| --- | --- |
| Document checklist | Documents View plus live `assertStudentVisibleDb`. Missing and inaccessible live students fail closed. Mock students are not used on the live plane. |
| Document request | Documents Edit. Live student visibility uses the database helper. |
| Document preview | Documents View. Live preview uses a short-lived signed URL. Student document lists strip `storagePath` / `storageBucket`. |
| Staff upload | Existing `uploadStudentDocument` ownership checks. Students cannot assign another student’s record. Staff expiry is optional and validated. Student uploads ignore `expiresOn`. |
| Task automation | Staff live sweep limited to visible students. Cron path requires `TASK_AUTOMATION_CRON_SECRET` and server admin env. No public unauthenticated cron route was added. |
| Digital Manager leads | `digital_marketing` View/Edit. Students Edit was not granted. HR and other roles without lead-status rights remain denied in unit checks. |
| Signup fee proof | Claimed registration requires proof. Files stay in the private bucket. Registration cannot verify a fee. |
| Appointment reschedule | Staff roles plus students/admissions Edit. Appointment loaded by id, then student visibility checked. Slot persisted only after validation. |
| Admin student profile | Existing `getStudentProfile` / officer visibility. Route existence does not bypass server authorization. |
| Live names | Live UUID records do not fall back to mock names. Demo fixture lookup stays on the demo plane. |
| CMS | Public inner pages read published payloads only. |
| Settings | Preference flags are not treated as delivery. |
| Finance evidence notes | Existing Finance verification and audit rules remain. Claimed is still not verified. |

---

## Secrets and storage

- Service-role / admin Supabase access stays server-side.
- Proof and student documents remain private.
- No public permanent document URLs were added.
- Production environment variables were not modified.
- Production migrations were not run.

---

## Negative cases covered locally

- Digital Manager does not receive students Edit.
- HR cannot update lead status in the mapper check.
- Claimed fee without proof is denied.
- Status-only reschedule is denied.
- Overlapping student appointment slots conflict.
- Live name resolver returns null instead of a mock name.
- Demo registration cannot succeed.
- Demo appointment reschedule does not report success.

---

## Security tests

| Check | Result |
| --- | --- |
| `e2e/security/access.spec.ts` inside the relevant Chromium suite | Listed through completion with no failure traces |
| Service-role key leak checks | Included in that security file |
| Live RLS matrix | **BLOCKED** |
| Live Storage signed URL | **BLOCKED** |
| Live Digital Manager 403/200 | **BLOCKED** |

---

## Remaining owner security actions

1. Apply `20261226130000_tasks_reminder_ref_unique.sql` on an isolated Preview database only.
2. If scheduled live automation is required on Vercel, set `TASK_AUTOMATION_CRON_SECRET` and admin Supabase env, then call the existing secret-gated server function from an owner-controlled scheduler. Do not publish an open cron URL.
3. Re-test checklist, preview, registration proof, reschedule, and Digital Manager leads with live JWTs on Preview.
