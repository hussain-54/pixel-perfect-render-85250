# Phase 5.8 Completed Items

**Date:** 2026-12-26  
**Branch:** `phase-5-7`

Statuses: PASS / PARTIAL / BLOCKED — SUPABASE / NOT TESTED / NOT APPLICABLE

---

## 1. Student and admin experience

| Item | Status | Notes |
| --- | --- | --- |
| Admin roster → student workspace | PASS | Demo `/admin/students` links to `/admin/students/$studentId?tab=assessment`. |
| Profile information | PASS | Overview shows email, phone, destination, intake, stage, consultant. |
| Document / application / appointment presentation | PASS | Documents and applications already on workspace tabs. Appointment history added to Overview using authorized `getAppointments`. |
| Honest empty states | PASS | Existing empty states retained. Appointment history empty copy added. |
| No mock leak into live-session views | PASS | Live name resolver still refuses mock fallback for UUID records. Live session **NOT TESTED**. |
| Responsive / loading / error | PARTIAL | Existing loaders and errors retained. Full viewport matrix covered by Playwright responsive suite when that suite executes. |

## 2. Documents and upload

| Item | Status | Notes |
| --- | --- | --- |
| Preview UI | PASS | Student, staff panel, and queue reuse `DocumentSecurePreview`. Demo files have no private object. |
| Progress, validation, type restriction, errors | PASS | Allowed MIME list, 10 MB cap, progress bar, retry/error copy. |
| Checklist Missing / Requested | PASS | Distinct copy and badges. |
| Rejected / pending / approved / missing | PASS | Existing status badges plus Requested/Missing. |
| Expired documents | PASS | Demo Ali Raza passport and IELTS show Expired. |
| No private storage paths in UI | PASS | Client payloads strip `storagePath` / `storageBucket`. Queue no longer prints a storage path. |
| Signed URL behind server authorization | PASS in code | Live signed preview **BLOCKED — SUPABASE**. |

## 3. Appointments

| Item | Status | Notes |
| --- | --- | --- |
| Booking / reschedule UI | PASS | Existing UTC date/time inputs retained. |
| Persistence failure honesty | PASS | Demo mutations still require the live data plane and do not report success. |
| Cancelled / rescheduled / completed display | PASS | History table shows recorded statuses. Student upcoming card includes Rescheduled. |
| Permissions | PASS | Existing appointment role checks unchanged. Live RLS **BLOCKED — SUPABASE**. |

## 4. Tasks and follow-ups

| Item | Status | Notes |
| --- | --- | --- |
| Create / edit / assign / status / due date | PASS | Existing Task Operations Center retained. |
| Overdue indicators | PASS | Existing overdue styling retained. |
| Automation isolated and idempotent | PASS in code | `reminder_ref` lookup and duplicate handling remain in live automation helpers. |
| No public cron endpoint | PASS | `vercel.json` has no cron. UI states there is no public cron URL. |
| Scheduled execution claim | PASS | UI states Vercel skips the in-process timer and owner scheduler config is required. |
| Infrastructure documentation | PASS | See deferred and remaining-limitations reports. |

## 5. HR and attendance

| Item | Status | Notes |
| --- | --- | --- |
| Directory, attendance, leave UI | PASS | Existing module retained. |
| Client validation and empty states | PASS | Existing validators retained. |
| Self-leave and unauthorized decisions denied | PASS | Unit checks still deny owner approve/reject and non-HR decisions. |
| Consistent labels | PASS | `formatStatusLabel` for badges, leave types, and current attendance copy. |
| No new HR policy / no auth bypass | PASS | Server rules unchanged. |

## 6. Finance

| Item | Status | Notes |
| --- | --- | --- |
| Signup vs university fees | PASS | Existing ledgers unchanged. |
| Claimed / verified / rejected / waived | PASS | Claimed remains distinct from verified. |
| Evidence notes and history | PASS | Existing Phase 5.7 wiring retained. |
| Unauthorized verification hidden | PASS | Existing Accounts verification path retained. Live queue **BLOCKED — SUPABASE**. |
| No fake payment success | PASS | Demo finance still fail-closes. |

## 7. CMS and public website

| Item | Status | Notes |
| --- | --- | --- |
| Homepage, About, Contact, Programs, Universities, Scholarships, Blog | PASS | Existing pages retained. Inner pages show source notes. |
| CMS inner-page UI without backend changes | PASS | Published SEO overlay is client-side. Live publish **BLOCKED — SUPABASE**. |
| Static fallback separated from CMS | PASS | Fallback note is shown when no published inner page exists. |
| SEO titles, descriptions, canonical, OG | PASS | Static `pageHead` remains. Published CMS can overlay title/description/OG/Twitter after load. Canonical stays the route URL. |
| Responsive public pages | PARTIAL | Covered by public + responsive Playwright when executed. |
| No invented partnerships or stats | PASS | This phase added no new marketing claims. Existing static marketing copy was not expanded. |

## 8. Universities, programs, scholarships

| Item | Status | Notes |
| --- | --- | --- |
| Listing, detail, filter, search | PASS | Existing catalog pages retained. |
| Ranking vs website | PASS | Ranking stays `—`. Website links require http(s). |
| Pagination / empty / error | PASS | Universities and programs already paginated. Scholarships now paginate client-side at 12. |
| Catalog permissions | PASS | Unchanged. Live catalog **BLOCKED — SUPABASE**. |

## 9. Notifications and settings

| Item | Status | Notes |
| --- | --- | --- |
| Preferences vs delivery | PASS | Settings still say flags do not send email. Inboxes say email/push are not connected. |
| Validation / a11y / feedback | PASS | Existing settings validation retained. |
| Settings contracts | PASS | Unchanged. |

## 10. General UX

| Item | Status | Notes |
| --- | --- | --- |
| Role dashboards | PARTIAL | Demo admin/counsellor/student shells covered by existing Playwright routes. Specialty live desks **BLOCKED — SUPABASE**. |
| Navigation, forms, tables | PASS | No new dead actions added. |
| Hydration / nested interactive issues | PARTIAL | Existing Playwright nested-button check remains. A dedicated hydration audit was not separately instrumented. |
| Keyboard labels | PASS | Existing labelled controls retained. |
| Brand / design system | PASS | Existing tokens and portal chrome retained. |
