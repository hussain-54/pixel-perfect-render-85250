# Phase 5.7 Implementation Report

**Date:** 2026-12-26  
**Starting commit:** `c063315cb0e74757c4f164669ea2afb5558438a7` on `phase-5-5`  
**Working branch:** `phase-5-7`  
**Production `main`:** untouched at `69f6ced875091a6997010eed3f3c651d604abfa3`

This report records implemented product changes. It is not a live Preview verification.

---

## Group 1 — Critical live fixes

### 1. Document checklist

- Live `portalGetDocumentChecklist` loads the student through `assertStudentVisibleDb`.
- Documents come from `listDocsForStudents`.
- Checklist resolution uses destination-specific templates, a generic baseline, or an empty result when no destination is recorded.
- Mock student lookup remains demo-only.
- Request flow uses the same resolved checklist.

### 2. Task automation and rejection follow-up

- New live sweep: `src/server/task-automation-live.ts`.
- Staff live runs are limited to visible students.
- Cron secret requests use the server admin client only when the secret matches and admin env is configured.
- `reminder_ref` makes generated tasks idempotent.
- Live document rejection calls `automateLiveDocumentRejectionFollowUp`.
- Vercel still skips the in-process scheduler.
- `vercel.json` still has no cron and no public endpoint.
- Migration `supabase/migrations/20261226130000_tasks_reminder_ref_unique.sql` adds a unique partial index. It was **not** applied.

### 3. Digital Manager leads

- `portalGetLeads` requires `digital_marketing` View.
- Lead status updates require `digital_marketing` Edit.
- Digital Manager default matrix remains students View and digital marketing Full.
- Digital Manager lead visibility is organisation-wide.
- Student CRM Edit was not granted.

### 4. Signup fee proof

- Claimed registration requires method, reference, and proof.
- Proof is stored in the existing private student-documents architecture.
- Registration never writes verified status.
- Waived/unpaid paths stay on existing business rules.
- Demo registration fail-closes.

### 5. Appointment rescheduling

- Staff UI collects a new date and UTC time.
- Server rejects missing, invalid, or past slots.
- Overlapping open appointments for the same student return 409.
- Success persists `scheduled_at` and writes an audit row.
- A failed save does not report success.

---

## Group 2 — Student and staff experience

- Student documents page uses secure preview when a file version exists.
- Counsellor/admin student document tabs use `StaffStudentDocumentsPanel`.
- Admin roster and dashboard open `/admin/students/$studentId`.
- Destination-aware checklists include a labelled generic fallback.
- Staff upload-on-behalf remains permission-gated and ownership-checked.

---

## Group 3 — Data correctness

- University mapping never presents a website URL as a ranking.
- Consultant metrics use live aggregates or an honest unavailable state.
- Live staff uploads persist validated `expires_on`.
- Live rendering prefers enriched names over mock lookups.
- Demo registration cannot report a successful live intake.
- University fee claim UI sends evidence notes.

---

## Group 4 — CMS and settings

- Admin CMS can edit inner-page keys.
- Public inner pages overlay published content only.
- Unpublished drafts stay private.
- Static marketing fallback remains.
- Notification switches are labelled preference-only.

---

## Files added

- `src/server/task-automation-live.ts`
- `src/lib/signup-fee-claim-rules.ts`
- `src/lib/appointment-reschedule-rules.ts`
- `src/lib/document-expiry-rules.ts`
- `src/lib/live-display-names.ts`
- `src/lib/cms-inner-pages.ts`
- `src/components/portal/StaffStudentDocumentsPanel.tsx`
- `src/routes/admin/students.$studentId.tsx`
- focused `*.test.ts` files listed in the regression report
- `supabase/migrations/20261226130000_tasks_reminder_ref_unique.sql`

## Schema

No Production migration was run. The reminder-ref unique index is the only new migration. Owner apply is limited to an isolated Preview database.

## Out of scope items left unchanged

Student fee payment portal, offer acceptance, admin pipeline mutations, bulk import, email sending, FBR live filing, and QS ranking were not added.
