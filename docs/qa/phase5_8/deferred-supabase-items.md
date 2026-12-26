# Phase 5.8 Deferred Supabase and Infrastructure Items

**Date:** 2026-12-26

Every item below needs a live Supabase project, Preview credentials, Storage, JWT session, or owner-controlled external infrastructure. None of these were configured in this phase.

Statuses: BLOCKED — SUPABASE

---

| Item | What remains | Why it needs Supabase or external infrastructure |
| --- | --- | --- |
| Live JWT session matrix | Sign in as Front Desk, Counsellor, Admission, Accounts, HR, Office Ops, Manager, Digital Manager, Admin, Student on Preview | Demo cookies are not JWTs. Role claims and RLS only exist on the live Auth plane. |
| Live RLS / IDOR | Direct URL access to another student’s documents, fees, appointments, tasks | Policies are enforced by Postgres RLS and server JWT clients. |
| Live document checklist | Checklist for a UUID student, missing student, unsupported destination | Live lookup uses `assertStudentVisibleDb` and `student_documents`. |
| Signed document preview and upload | Short-lived signed URL, private bucket write, staff upload on behalf | Objects live in the private `student-documents` bucket. |
| Live `expires_on` persistence | Staff expiry save and expiring-soon queue from real rows | Demo fixtures already display recorded dates. Live persist needs the documents table. |
| Front Desk live registration with proof | Claimed signup fee plus private proof file | Demo registration fail-closes by design. |
| Finance claim / verify / reject / waive persist | Accounts RPC and audit history | Demo finance queues require the live data plane. |
| Live appointment book / reschedule / conflict 409 | Persist `scheduled_at` and detect overlapping slots | Demo mutations correctly refuse to report success. |
| Live task sweep and rejection follow-up | Create idempotent `reminder_ref` tasks on live rows | Needs live applications, documents, and tasks tables. |
| Unique `reminder_ref` index | Apply the existing migration on an isolated Preview database | This phase must not apply migrations. Application-level duplicate handling remains. |
| Vercel scheduled automation | Owner configures `TASK_AUTOMATION_CRON_SECRET` and a private scheduler | No public cron was added. Scheduled execution cannot be claimed without that config. |
| CMS draft/publish | Publish `page.about` / services / contact / destinations | Demo CMS reports schema-not-ready. Public pages keep static fallback. |
| Live catalog rows | Universities, programs, scholarships listing from published tables | Local live catalog was empty/unavailable without Preview data. |
| Live consultant aggregates | Appointment/application/offer/visa counts | Demo fixtures only. |
| Live name enrichment | UUID student/consultant names | Demo fixture lookup is isolated to demo ids. |
| Notification delivery | Email or push send | No provider is connected. Preferences remain flags only. |
| Password-reset email lifecycle | Inbox + Auth redirect allow-list | Playwright case is skipped without that infrastructure. |
| Specialty env-gated Playwright smokes | `.env.e2e` live desk accounts | Demo has no Front Desk / Admission / Accounts / HR live users. |
| Interactive Vercel Preview | Deployment Protection / SSO session | Previous phases recorded this blocker. This phase did not obtain Preview access. |
| Production deploy / Production migration / Production env | Intentionally out of scope | `main` and Production must remain untouched. |
