# Phase 5.7 Workflow Acceptance Report

**Date:** 2026-12-26  
**Environment:** local Vite `http://127.0.0.1:3017`, demo accounts only  
**Live Preview / JWT / RLS:** BLOCKED

Demo browser checks prove UI wiring and fail-closed behaviour. They do not prove live persistence.

---

## Critical workflows

| Workflow | What was exercised | Result |
| --- | --- | --- |
| Live document checklist | Source and unit tests require `assertStudentVisibleDb` | Code **FIXED**. Live student UUID checklist **BLOCKED**. |
| Live task automation | Source and unit tests require live sweep, rejection follow-up, idempotent refs | Code **FIXED** / scheduled Vercel run **PARTIAL**. Live sweep **BLOCKED**. |
| Digital Manager leads | Unit positive/negative permission tests | Code **FIXED**. Live Digital Manager login **BLOCKED**. Demo has no Digital Manager account. |
| Signup fee proof | Unit rules; registration source requires proof | Code **FIXED**. Live Front Desk registration **BLOCKED**. Demo admin `/staff/register` redirected to `/admin/dashboard`. |
| Appointment reschedule | Demo counsellor opened Reschedule, entered `2027-01-15` `10:00`, saved | Dialog **VERIFIED**. Save returned `Updating appointment status requires the live data plane.` Original `06 Oct 2026 · 12:00` slot remained. Live persist **BLOCKED**. |

---

## Remaining product workflows

| Workflow | Evidence | Result |
| --- | --- | --- |
| Student document preview | Demo student `/student/documents` | Page **VERIFIED**. Ayesha had no requirement rows, so no Preview button. |
| Counsellor document preview/upload | Demo counsellor `/staff/students/s1?tab=documents` | **VERIFIED**. Preview, Replace, Upload, optional expiry present. Passport preview returned `No private file is available for preview.` |
| Admin student profile | Demo admin `/admin/students` → `/admin/students/s1?tab=assessment` and Documents tab | **VERIFIED** on demo records. |
| Destination-aware checklist | Unit tests for UK, Japan generic, empty destination | **VERIFIED** in unit tests. Live request **BLOCKED**. |
| CMS inner pages | Public `/about`, `/services`, `/contact`, `/destinations`; demo `/admin/website?tab=about` | Public static fallback **VERIFIED**. Demo CMS fail-closed **VERIFIED**. Live publish **BLOCKED**. |
| Ranking vs website | Demo `/admin/universities` website column; unit mapper | **VERIFIED**. Public `/universities` showed honest `No universities` for the local live catalog. |
| Consultant metrics | Demo `/admin/consultants` | Demo fixture metrics **VERIFIED**. Live aggregates **BLOCKED**. |
| Live document expiry | Unit validation; counsellor expiry field | UI **VERIFIED**. Live persist **BLOCKED**. |
| Staff upload on behalf | Counsellor student documents panel | UI **VERIFIED**. Live upload **BLOCKED**. |
| Finance evidence notes | Demo `/admin/finance` university tab | Source wired. Demo queue fail-closed **VERIFIED**. Live claim **BLOCKED**. |
| Live name lookup | Demo student dashboard counsellor `Usman`; demo admin leads consultant names | Demo **VERIFIED**. Live UUID lookup **BLOCKED**. |
| Demo registration consistency | Source throws live-plane required | Code **FIXED**. Interactive Front Desk demo account does not exist. |
| Settings notification flags | Demo `/admin/settings?tab=notifications` | **VERIFIED**. Copy states the switches do not send email. Saves disabled on demo. |

---

## End-to-end statement

No live authenticated workflow was verified end-to-end. Demo UI paths above were exercised. Live persistence, RLS, Storage signed URLs, Front Desk registration, Digital Manager access, and Finance claim evidence remain **BLOCKED**.
