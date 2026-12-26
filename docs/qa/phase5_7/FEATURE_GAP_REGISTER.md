# Phase 5.7 Feature Gap Register

**Date:** 2026-12-26  
**Branch:** `phase-5-7`  
**Baseline:** Phase 5.5 delivery `c063315cb0e74757c4f164669ea2afb5558438a7`  
**Inventory source:** owner-provided Phase 5.7 codebase inventory. A second broad audit was not repeated.

Statuses: FIXED / VERIFIED / PARTIAL / BLOCKED / NOT TESTED / OUT OF SCOPE

Local unit, lint, type, build, demo-browser, and demo E2E evidence is not live RLS proof.

---

## Five highest-priority live defects

| ID | Gap | Source files | Root cause | Implementation | Tests | Result | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0-1 | Document checklist live lookup | `src/server/portal-documents.ts`, `src/components/portal/DocumentsQueue.tsx`, `src/types/documents-queue.ts` | `portalGetDocumentChecklist` used mock `assertStudentVisible` / `visibleStudents` | Live plane uses `assertStudentVisibleDb` + `listDocsForStudents` + `resolveDocumentChecklist`. Demo mock lookup stays on the demo plane. Missing destination returns an empty checklist. Unknown destinations use a generic baseline. | `src/lib/phase57-regression.test.ts` | Unit source/authorization checks PASS. Live JWT checklist **BLOCKED**. | **FIXED** in code. Live integration **BLOCKED**. |
| P0-2 | Task automation on live data | `src/server/task-automation-live.ts`, `src/server/portal-tasks.ts`, `src/server/task-automation-scheduler.ts`, `src/server/portal-documents.ts`, `src/components/portal/TaskOperationsCenter.tsx`, `vercel.json` | Sweep read mock applications/offers/documents and created mock tasks. Live rejection did not create a live follow-up. Vercel skips the in-process timer and no public cron exists. | Live JWT sweep scoped to visible students. Cron secret path uses the server admin client only when `TASK_AUTOMATION_CRON_SECRET` matches and admin env is configured. Idempotent `reminder_ref`. Live rejection creates a follow-up task. No public cron endpoint. Unique index migration added, not applied. | `phase57-regression.test.ts` | Unit wiring PASS. Live sweep / Preview cron **BLOCKED**. | **PARTIAL** — code and secret-gated server path exist. Vercel scheduled execution still needs owner secret/config. Unique index not applied. |
| P0-3 | Digital Manager lead permission mismatch | `src/routes/staff/leads.tsx`, `src/lib/staff-nav.ts`, `src/server/portal-data.ts`, `src/lib/lead-mappers.ts`, `src/lib/business-permissions.ts` | Route used `digital_marketing`; server list/status required `students` View/Edit. Default Digital Manager matrix has marketing Full and students View only. | Leads GET/status now require `digital_marketing` View/Edit. Digital Manager sees organisation leads and may update status. Students Edit was not granted. Server authorization was not weakened. | Positive/negative mapper and source tests in `phase57-regression.test.ts` and `lead-mappers.test.ts` | Unit PASS. Live Digital Manager account **BLOCKED**. | **FIXED** in code. Live desk **BLOCKED**. |
| P0-4 | Signup fee proof required during registration | `src/routes/staff/register.tsx`, `src/routes/staff/students.tsx`, `src/server/portal-intake.ts`, `src/routes/staff/intake.$studentId.tsx`, `src/lib/signup-fee-claim-rules.ts` | Registration could mark claimed with amount/method/reference and no proof. | Claimed registration requires method, reference, and a validated private proof file. Registration never marks verified. Finance verification remains the Accounts path. Demo registration fail-closes. | `signup-fee-claim-rules.test.ts`, `phase57-regression.test.ts` | Unit PASS. Live Front Desk registration **BLOCKED**. Demo has no Front Desk account; `/staff/register` is not reachable from demo admin/counsellor. | **FIXED** in code. Live upload **BLOCKED**. |
| P0-5 | Appointment rescheduling must change the slot | `src/routes/staff/appointments.tsx`, `src/lib/appointment-status-rules.ts`, `src/lib/appointment-reschedule-rules.ts`, `src/server/portal-data.ts`, `src/services/db.ts` | Reschedule changed status only. | Dialog requires a new date and time. Server validates a future UTC slot, student conflict 409, persists `scheduled_at`, audits `appointment.rescheduled`, and fails if the saved slot does not match. Demo mutation remains live-plane required and does not report success. | `appointment-reschedule-rules.test.ts`, `phase57-regression.test.ts` | Unit PASS. Demo dialog verified; save returned the honest live-plane error and left the original slot unchanged. Live persist **BLOCKED**. | **FIXED** in code. Live persist **BLOCKED**. |

---

## Remaining verified product gaps

| ID | Gap | Source files | Implementation | Status | Remaining limitation |
| --- | --- | --- | --- | --- | --- |
| A | Student and counsellor document preview | `src/routes/student/documents.tsx`, `src/components/portal/StaffStudentDocumentsPanel.tsx`, `src/components/portal/StudentProfileWorkspace.tsx`, `src/components/portal/DocumentsQueue.tsx`, `src/server/portal-documents.ts`, `src/server/portal-data.ts` | Reuses `DocumentSecurePreview` and signed short-lived URLs. Student lists strip storage paths. Preview is offered when a version exists. | **FIXED** UI/API wiring. Demo preview **VERIFIED** as honest “No private file is available for preview.” Live signed preview **BLOCKED**. |
| B | Admin student profile navigation | `src/routes/admin/students.tsx`, `src/routes/admin/students.$studentId.tsx`, `src/routes/admin/dashboard.tsx`, `src/components/portal/PortalShell.tsx` | Admin roster/dashboard link to `/admin/students/$studentId`, which reuses the authorized student workspace. Server visibility remains in `getStudentProfile`. | **FIXED**. Demo admin opened Ali Raza from the roster. Live authorization **BLOCKED**. |
| C | Destination-aware checklists | `src/types/documents-queue.ts`, `DocumentsQueue.tsx`, `portal-documents.ts` | Supported destinations keep existing templates. Other destinations use a labelled generic consultancy baseline. Empty destination returns no checklist. No country-specific legal lists were invented. | **FIXED**. Live checklist retrieval **BLOCKED**. |
| D | CMS inner pages | `src/lib/cms-types.ts` / defaults, `src/lib/cms-inner-pages.ts`, `src/server/portal-cms.ts`, `src/routes/admin/website.tsx`, `about.tsx`, `services.tsx`, `contact.tsx`, `destinations.tsx` | Admin keys `page.about` / `page.services` / `page.contact` / `page.destinations`. Public pages overlay published hero/SEO only. Drafts stay unpublished. Static fallback remains. Marketing pages were not rewritten. | **FIXED**. Demo admin CMS **VERIFIED** fail-closed: “CMS schema is not ready.” Public `/about`, `/services`, `/contact`, `/destinations` **VERIFIED** static fallback. Live publish **BLOCKED**. |
| E | University ranking/website mismatch | `src/lib/catalog-mappers.ts`, `src/components/site/blocks.tsx`, `src/routes/admin/universities.tsx` | Schema has `website` and no ranking column. Mapper always sets ranking to `—` and maps `website` separately. Public cards show a website link and never treat a URL as a ranking. No QS feature. | **FIXED**. Unit PASS. Demo admin universities **VERIFIED** website column. Local public `/universities` showed an honest empty live catalog. |
| F | Consultant roster metrics | `src/lib/consultant-mappers.ts`, `src/routes/admin/consultants.tsx`, `src/server/portal-data.ts` | Live roster loads appointment/application/offer/visa/completed aggregates. Unavailable metrics stay `null` and render `—`. | **FIXED**. Demo consultants page showed fixture metrics. Live aggregates **BLOCKED**. |
| G | Live document expiry | `src/server/portal-documents.ts`, `src/lib/document-expiry-rules.ts` | Staff live upload validates and persists `expires_on`. Student upload ignores `expiresOn`. Expiring-soon queue uses stored dates. Follow-up uses the live automation helper. Demo expiry behaviour preserved. | **FIXED** in code. Live expiry persist **BLOCKED**. |
| H | Staff upload on behalf of students | `portal-documents.ts`, `StaffStudentDocumentsPanel.tsx`, `DocumentsQueue.tsx` | Existing `uploadStudentDocument` remains ownership-checked. Staff UI appears only where the workspace allows notes/upload. Review stays in the documents queue. | **FIXED**. Demo counsellor student documents **VERIFIED** Preview/Replace/Upload and optional expiry. Live upload **BLOCKED**. |
| I | University fee claim evidence notes | `src/routes/admin/finance.tsx`, `src/server/portal-finance.ts` | Claim form now sends `evidenceNotes`. API already persisted `evidence_notes`. | **FIXED**. Demo finance **VERIFIED** fail-closed: university fee queue requires the live data plane. Live claim UI **BLOCKED**. |
| J | Live name lookup consistency | `src/lib/live-display-names.ts`, `src/services/index.ts`, student dashboard/appointments/profile, `src/routes/admin/leads.tsx`, `portal-data.ts` | Live plane uses server-enriched names and does not fall back to mock lookups for UUID records. Demo lookup remains for fixture ids. | **FIXED**. Demo student dashboard showed counsellor Usman. Demo admin leads showed consultant names. Live name enrichment **BLOCKED**. |
| K | Demo registration consistency | `src/server/portal-intake.ts`, `src/server/portal-front-desk.ts` | Demo registration throws that the live data plane is required instead of reporting success. | **FIXED**. Live Front Desk registration **BLOCKED**. |
| L | Settings notification flags | `src/lib/admin-settings-rules.ts`, `src/routes/admin/settings.tsx` | No email provider was invented. Flags remain preference-only. UI states that the switches do not send email. | **FIXED**. Demo settings notifications **VERIFIED**. |

---

## Explicit non-goals

| Item | Status |
| --- | --- |
| Student fee payment portal | OUT OF SCOPE |
| Student offer acceptance | OUT OF SCOPE |
| Admin pipeline mutations outside current product scope | OUT OF SCOPE |
| Student bulk import | OUT OF SCOPE |
| Email-sending product | OUT OF SCOPE |
| FBR live filing | OUT OF SCOPE |
| QS ranking column | OUT OF SCOPE |
| Fail-closed demo specialty modules treated as broken live UI | OUT OF SCOPE |
