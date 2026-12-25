# GlobalRoots — Route Inventory (Playwright QA)

**Source:** `src/routes/**` + `src/routeTree.gen.ts`  
**Generated for:** Full Playwright QA Audit (updated 2026-12-21 Phase 3)  
**Do not invent routes.** Paths below are implemented modules only.

## Summary counts

| Group | Count (URL surfaces) |
| --- | ---: |
| Public marketing | 15 |
| Auth / session utility | 5 |
| Student portal | 6 (+ layout/index redirect) |
| Staff portal | 20 (+ layout/index redirect + 2 dynamic) |
| Admin portal | 25 (+ layout/index + accounts redirect + blog edit) |
| Infra | `/sitemap-articles.xml`, root layout |

## Public

| URL | File |
| --- | --- |
| `/` | `src/routes/index.tsx` |
| `/about` | `src/routes/about.tsx` |
| `/services` | `src/routes/services.tsx` |
| `/destinations` | `src/routes/destinations.tsx` |
| `/success-stories` | `src/routes/success-stories.tsx` |
| `/contact` | `src/routes/contact.tsx` |
| `/programs` | `src/routes/programs.tsx` |
| `/universities` | `src/routes/universities.tsx` |
| `/scholarships` | `src/routes/scholarships.tsx` |
| `/resources` | `src/routes/resources.tsx` |
| `/student-visa` | `src/routes/student-visa.tsx` |
| `/blog` | `src/routes/blog.tsx` |
| `/blog/$slug` | `src/routes/blog_.$slug.tsx` |
| `/privacy` | `src/routes/privacy.tsx` |
| `/terms` | `src/routes/terms.tsx` |

Primary header nav (6): Home, About Us, Services, Destinations, Success Stories, Contact Us — `src/data/navigation.ts`.

## Auth

| URL | File |
| --- | --- |
| `/sign-in` | `src/routes/sign-in.tsx` |
| `/sign-up` | `src/routes/sign-up.tsx` |
| `/forgot-password` | `src/routes/forgot-password.tsx` |
| `/reset-password` | `src/routes/reset-password.tsx` |
| `/change-password` | `src/routes/change-password.tsx` |

## Student (`requirePortalAccess("student")`)

| URL | File |
| --- | --- |
| `/student/dashboard` | `src/routes/student/dashboard.tsx` |
| `/student/appointments` | `src/routes/student/appointments.tsx` |
| `/student/documents` | `src/routes/student/documents.tsx` |
| `/student/applications` | `src/routes/student/applications.tsx` |
| `/student/profile` | `src/routes/student/profile.tsx` |
| `/student/notifications` | `src/routes/student/notifications.tsx` |

## Staff (`requirePortalAccess("staff")` + matrix / FD gates)

| URL | File |
| --- | --- |
| `/staff/dashboard` | `src/routes/staff/dashboard.tsx` |
| `/staff/front-desk` | `src/routes/staff/front-desk.tsx` |
| `/staff/register` | `src/routes/staff/register.tsx` |
| `/staff/intake` | `src/routes/staff/intake.tsx` |
| `/staff/intake/$studentId` | `src/routes/staff/intake.$studentId.tsx` |
| `/staff/students` | `src/routes/staff/students.tsx` |
| `/staff/students/$studentId` | `src/routes/staff/students.$studentId.tsx` |
| `/staff/appointments` | `src/routes/staff/appointments.tsx` |
| `/staff/applications` | `src/routes/staff/applications.tsx` |
| `/staff/documents` | `src/routes/staff/documents.tsx` |
| `/staff/offers` | `src/routes/staff/offers.tsx` |
| `/staff/tasks` | `src/routes/staff/tasks.tsx` |
| `/staff/leads` | `src/routes/staff/leads.tsx` |
| `/staff/reports` | `src/routes/staff/reports.tsx` |
| `/staff/activity` | `src/routes/staff/activity.tsx` |
| `/staff/finance` | `src/routes/staff/finance.tsx` |
| `/staff/banking` | `src/routes/staff/banking.tsx` |
| `/staff/hr` | `src/routes/staff/hr.tsx` |
| `/staff/marketing` | `src/routes/staff/marketing.tsx` |
| `/staff/operations` | `src/routes/staff/operations.tsx` |

## Admin (`requirePortalAccess("admin")`)

### Sidebar

| URL | File |
| --- | --- |
| `/admin/dashboard` | `src/routes/admin/dashboard.tsx` |
| `/admin/students` | `src/routes/admin/students.tsx` |
| `/admin/appointments` | `src/routes/admin/appointments.tsx` |
| `/admin/applications` | `src/routes/admin/applications.tsx` |
| `/admin/documents` | `src/routes/admin/documents.tsx` |
| `/admin/finance` | `src/routes/admin/finance.tsx` |
| `/admin/banking` | `src/routes/admin/banking.tsx` |
| `/admin/hr` | `src/routes/admin/hr.tsx` |
| `/admin/marketing` | `src/routes/admin/marketing.tsx` |
| `/admin/website` | `src/routes/admin/website.tsx` |
| `/admin/blog` | `src/routes/admin/blog.tsx` |
| `/admin/operations` | `src/routes/admin/operations.tsx` |
| `/admin/reports` | `src/routes/admin/reports.tsx` |
| `/admin/users-roles` | `src/routes/admin/users-roles.tsx` |
| `/admin/settings` | `src/routes/admin/settings.tsx` |

### Deep / secondary

| URL | File |
| --- | --- |
| `/admin/blog/edit` | `src/routes/admin/blog_.edit.tsx` |
| `/admin/leads` | `src/routes/admin/leads.tsx` |
| `/admin/universities` | `src/routes/admin/universities.tsx` |
| `/admin/programs` | `src/routes/admin/programs.tsx` |
| `/admin/scholarships` | `src/routes/admin/scholarships.tsx` |
| `/admin/consultants` | `src/routes/admin/consultants.tsx` |
| `/admin/leaderboard` | `src/routes/admin/leaderboard.tsx` |
| `/admin/import-export` | `src/routes/admin/import-export.tsx` |
| `/admin/notifications` | `src/routes/admin/notifications.tsx` |
| `/admin/audit-logs` | `src/routes/admin/audit-logs.tsx` |
| `/admin/accounts` | redirects → `/admin/users-roles?tab=users` |

## Coverage checklist (suite mapping)

| Area | Playwright suite | Runnable without E2E_* |
| --- | --- | --- |
| Public pages + nav + form | `e2e/public/` | Yes |
| Auth validation + demo login | `e2e/auth/sign-in.spec.ts` | Yes (DEV demo) |
| Password UI without inbox | `e2e/auth/password-recovery.spec.ts` | Yes |
| Student modules + nested-button check + staff detail deny | `e2e/student/` | Yes (demo student) |
| Staff counsellor CRM + FD/intake deny + specialty shell | `e2e/staff/counsellor.spec.ts` | Yes (demo consultant) |
| FD unauth + counsellor deny + env dry-run | `e2e/staff/front-desk.spec.ts` | Unauth/deny yes; auth only with `E2E_FD_*` |
| Accounts unauth + counsellor guard + env smoke | `e2e/staff/accounts.spec.ts` | Unauth/guard yes; auth only with `E2E_ACC_*` |
| Specialty unauth redirects | `e2e/staff/specialty-blocked.spec.ts` | Yes |
| FD / Accounts / AO / HR / MKT / Ops / Manager smokes | specialty suite | Only with matching `E2E_*` |
| Lifecycle FD→fee→student | specialty suite | BLOCKED |
| Admin sidebar + deep links | `e2e/admin/` | Yes (demo admin) |
| Responsive 5 viewports | `e2e/responsive/` | Yes (Chromium) |
| Cross-role / unauth security | `e2e/security/` | Yes |
| Password email E2E | security + password-recovery suites | BLOCKED |

Phase 3 Chromium result for the runnable rows above: **PASS**. Credentialed specialty / lifecycle / inbox rows: **BLOCKED**.

## Auth model notes

- DEV demo: `ayesha@…`, `consultant@…`, `admin@…` — see `src/lib/demo-auth.ts` (PROD hard-off).
- Specialty business roles require live Supabase staff accounts + `E2E_*` env vars.
- Counsellor default matrix: View on fees / HR / reports; no View on banking / marketing / operations. Runtime Admin grants can differ.
