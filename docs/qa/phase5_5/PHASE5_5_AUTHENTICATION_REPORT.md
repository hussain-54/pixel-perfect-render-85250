# Phase 5.5 Authentication Report

**Date:** 2026-12-26  
**Planes:** local Mode A `http://127.0.0.1:3000`, Preview `phase-5-4` and later `phase-5-5` deployments, Production untouched.

Statuses: PASS / FAIL / BLOCKED / NOT TESTED / NOT COMPLETED / DEFERRED

Demo auth is development-only. Preview and Production builds disable demo accounts.

---

## 1. Preview authentication

| Check | Result |
| --- | --- |
| Preview env vars | None listed |
| Preview client bundle project host | Absent |
| Interactive Preview sign-in | **BLOCKED** by Vercel SSO |
| Unauthenticated Preview `/admin/dashboard`, `/staff/dashboard`, `/student/dashboard` | 307 to matching `/sign-in?redirect=...` via authenticated `vercel curl` on the Phase 5.4 Preview, Ready `phase-5-5` Preview `dpl_G3TBihdCkAqeNXrqiE76XocjkNEW`, and later Ready Preview `dpl_2gWuoGnecbTmNgKsJqikSs8WqH8r` |
| Live Preview JWT / session | **NOT TESTED** |
| Live specialty roles | **NOT TESTED** |

Preview cannot authenticate live users until isolated credentials are set and the deployment is rebuilt.

---

## 2. Local demo authentication

| Check | Result |
| --- | --- |
| Demo student login lands `/student/dashboard` | **PASS** (browser + Playwright) |
| Demo consultant login lands `/staff/dashboard` | **PASS** (Playwright) |
| Demo admin login lands `/admin/dashboard` | **PASS** (browser + Playwright) |
| Session persists after refresh | **PASS** (Playwright) |
| Logout returns to sign-in | **PASS** (Playwright) |
| Unauthenticated portal URLs redirect to sign-in | **PASS** |
| Student cannot stay on `/admin/hr`, `/admin/finance`, or `/staff/dashboard` | **PASS** — redirected to `/student/dashboard` |
| Incorrect password shows an error | **PASS** (Playwright) |
| Password-reset inbox chain | **BLOCKED** — no test inbox / redirect allow-list |

Local `.env` has a Supabase URL and publishable key, but no service-role key and no staging JWTs. Live local JWT sign-in was **NOT TESTED**. The local host was not confirmed as disposable staging, so no live mutations were performed.

---

## 3. Role routing observed

| Actor | Result |
| --- | --- |
| Demo admin | Admin shell |
| Demo student | Student shell; admin/staff URLs denied |
| Demo counsellor | Staff shell; Playwright counsellor routes **PASS** |
| Front Desk / Accounts / Admission / HR / Marketing / Ops / Manager live accounts | **BLOCKED** — `.env.e2e` and `E2E_*` credentials absent |

---

## 4. Remaining owner actions

1. Configure isolated Preview Auth and database credentials.
2. Complete Vercel SSO as an authorized team member.
3. Provide staging test accounts for specialty desks.
4. Do not copy Production secrets into Preview.
