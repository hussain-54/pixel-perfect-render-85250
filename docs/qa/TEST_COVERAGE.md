# GlobalRoots — Playwright Test Coverage Map

**Audit date:** 2026-12-21 (Phase 3)  
**Prior maps:** 2026-12-07; 2026-12-20 Phase 2  
**Legend:** PASS = executed and passed · BLOCKED = skipped with reason · NOT TESTED = not executed · N/A = out of scope

Final Chromium run: **156 discovered, 144 passed, 0 failed, 12 skipped**.

Firefox / WebKit: **NOT TESTED**.

## Public

| Route / behaviour | Status | Spec |
| --- | --- | --- |
| `/` … `/terms` static loads (14, including `/student-visa`) | PASS | `e2e/public/pages.spec.ts` |
| Primary nav 6 labels | PASS | same |
| Free Consultation → `#free-consultation` | PASS | same |
| WhatsApp `wa.me` | PASS | same |
| Consultation empty validation (Enquire Now) | PASS | same |
| Blog list (+ detail if link) | PASS | same |
| Footer | PASS | same |

## Auth

| Behaviour | Status | Spec |
| --- | --- | --- |
| Auth route loads | PASS | `e2e/auth/sign-in.spec.ts` (16/16 on the full suite) |
| Empty / invalid email / wrong password | PASS | same |
| Demo student / consultant / admin login | PASS | same |
| Session refresh | PASS | same |
| Logout | PASS | same |
| Unauth portal → sign-in | PASS | same |
| Forgot-password empty / invalid email | PASS | `e2e/auth/password-recovery.spec.ts` |
| `/reset-password` without recovery session | PASS | same |
| Password email reset E2E | BLOCKED | `e2e/auth/password-recovery.spec.ts`, `e2e/security/access.spec.ts` |
| Auth spec × 3 | NOT TESTED in Phase 3 | Product login/session code unchanged; Phase 2 recorded 16/16 × 3 |

## Student (demo)

| Route / behaviour | Status |
| --- | --- |
| dashboard, appointments, documents, applications, profile, notifications | PASS |
| Sidebar navigation | PASS |
| Notifications list has no nested buttons | PASS |
| Cannot open `/staff/students/s1` | PASS |

## Staff counsellor (demo)

| Route / behaviour | Status |
| --- | --- |
| CRM modules (dashboard…activity) | PASS |
| Redirect away from `/staff/front-desk`, `/staff/register`, `/staff/intake` | PASS |
| `/staff/finance` and `/staff/hr` stay in staff shell (default View) | PASS |
| `/staff/banking`, `/staff/marketing`, `/staff/operations` never open `/admin` | PASS |
| Front Desk unauth (`/staff/front-desk`, `/staff/register`, `/staff/intake`) | PASS |
| Front Desk authenticated smoke (env) | BLOCKED — needs `E2E_FD_*` |
| Accounts unauth (`/staff/finance`, `/staff/banking`) | PASS |
| Counsellor finance/banking stay on staff, not admin | PASS |
| Accounts / banking authenticated smoke (env) | BLOCKED — needs `E2E_ACC_*` |
| Lifecycle FD→fee→student | BLOCKED — staging data |

Counsellor default matrix grants View on fees, HR, and reports. Tests assert that existing matrix, not invented denials. Live Admin matrix edits can allow a specialty URL that the default matrix denies; Playwright still requires the session never lands on `/admin`.

## Specialty desks

| Route / behaviour | Status |
| --- | --- |
| Unauth `/staff/intake`, `/staff/hr`, `/staff/marketing`, `/staff/operations`, `/staff/banking` | PASS |
| Admission Team authenticated smoke | BLOCKED — needs `E2E_AO_*` |
| HR authenticated smoke | BLOCKED — needs `E2E_HR_*` |
| Digital Marketing authenticated smoke | BLOCKED — needs `E2E_MKT_*` |
| Office Ops authenticated smoke | BLOCKED — needs `E2E_OPS_*` |
| Manager authenticated smoke | BLOCKED — needs `E2E_MGR_*` |

Demo counsellor is not used as a substitute for those desks.

## Admin (demo)

| Route | Status |
| --- | --- |
| 15 sidebar modules | PASS |
| Deep links (leads, catalog, audit, …) | PASS |
| `/admin/accounts` → users-roles | PASS |

## Responsive

| Viewport | Public shells | Portal shells | Mobile nav |
| --- | --- | --- | --- |
| 1440×900 | PASS | PASS | — |
| 1366×768 | PASS | PASS | — |
| 768×1024 | PASS | PASS | — |
| 390×844 | PASS | PASS | PASS |
| 360×800 | PASS | PASS | — |

Chromium only. Firefox / WebKit viewports: **NOT TESTED**.

## Security

| Check | Status |
| --- | --- |
| Unauth protected portals | PASS |
| Unauth specialty + `/admin/users-roles` | PASS |
| Student ↛ admin/staff | PASS |
| Student ↛ `/staff/students/s1` | PASS |
| Consultant ↛ admin | PASS |
| Admin ↛ student home | PASS |
| No service-role in homepage / sign-in HTML | PASS |
| No service-role on `/about`, `/sign-up`, `/forgot-password`, `/privacy` | PASS |
| Password email E2E | BLOCKED |
| Destructive IDOR / RLS mutation vs prod | N/A (forbidden) |
| Live cross-student record isolation | BLOCKED — needs staging identities |
| Unit counsellor matrix / student self-scope / demo PROD hard-off | PASS (`src/lib/phase3-security-regression.test.ts`, specialty route-guard tests) |

## Not claimed as covered

- Firefox / WebKit
- Live Supabase staging matrix E1–E10
- Authenticated Front Desk registration / search / fee queues
- Authenticated Accounts verification / ledger mutations
- Authenticated Admission / HR / Digital / Ops / Manager desks
- Real student create / fee verify / invite flows
- Recovery email delivery, token consume, login with the new password
- Production URL mutation testing
- 100% of dynamic blog slugs or every CMS content variant
- Vercel Preview / Production runtime
