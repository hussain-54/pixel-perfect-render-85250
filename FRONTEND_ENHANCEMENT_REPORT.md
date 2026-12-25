# GlobalRoots — Frontend Enhancement Report (Phase 4)

**Date:** 2026-12-22  
**Scope:** Preserve-brand frontend professionalization of public, auth, student, staff, specialty, and admin surfaces.  
**Out of scope this phase:** schema, RLS, auth logic, route URLs, query contracts, commit, push, and production deploy.

## Executive summary

Phase 4 kept the navy / royal / bright language, Manrope + Fraunces, the PNG lockup, the six-link header, existing routes, and business outcomes. The homepage now restores the unused why-us, partnered-university carousel, scholarships teaser, visa band, and FAQ using current data and honest copy. Portals share stronger Retry recovery, `StatusBadge` language, aligned control heights, and 44px primary touch targets.

Static gates stayed green: TypeScript, Vitest **655 / 655**, lint, and Chromium Playwright **144 passed / 0 failed / 12 skipped**. `npm run build` exited 0 and emitted client assets under `.output/public`, while `.output/server/index.mjs` is still absent.

**Verdict:** **CONDITIONAL GO** for local frontend quality. **NO-GO** for production deploy sign-off until the Nitro/SSR server entry is produced and remaining release blockers are cleared.

## Confirmed product decisions

1. Six-link header stays: Home, About Us, Services, Destinations, Success Stories, Contact Us. CMS may override a matching label, so the live header can show “Study Destinations” while the route remains `/destinations`.
2. Homepage proof sections use existing `whyUs`, `featuredScholarships`, `faqs`, and `UniversityLogoCarousel` data.
3. `GoogleReviewsSection` stays unmounted. Verified ratings are not available.
4. Visa and scholarship copy asks visitors to confirm details with a consultant. Visa outcomes are not guaranteed.

## Files changed

Presentation-layer updates landed across shared chrome, public routes, and portal desks. The working tree also still contains earlier uncommitted Phase 3 files; this report records the Phase 4 frontend surfaces.

### Shared system and shells

- `src/styles.css` — `field-control`, local `article-body`, `gr-progress` with reduced-motion kill
- `src/components/ui/button-variants.ts`, `src/components/ui/button.tsx`, `src/components/ui/select.tsx`, `src/components/ui/input.tsx`
- `src/components/common.tsx` — `ErrorState` Retry `min-h-11`; `onRetry?: (() => void) | undefined`
- `src/components/StatusBadge.tsx`, `src/components/JourneyTracker.tsx`
- `src/components/site/Header.tsx`, `MobileNavDrawer.tsx`, `SiteLayout.tsx`, `SiteSearch.tsx`, `SocialLinks.tsx`, `RoleSwitcher.tsx`, `blocks.tsx`
- `src/components/auth/AuthShell.tsx`, `AuthPasswordField.tsx`
- `src/components/portal/PortalShell.tsx`

### Public and auth routes

- `src/routes/index.tsx`, `destinations.tsx`, `contact.tsx`, `universities.tsx`, `programs.tsx`, `scholarships.tsx`, `blog.tsx`, `blog_.$slug.tsx`, `resources.tsx`

### Student

- `src/routes/student/dashboard.tsx`, `applications.tsx`, `documents.tsx`, `appointments.tsx`, `notifications.tsx`, `profile.tsx`

### Staff, specialty, shared workspaces

- `src/routes/staff/dashboard.tsx`, `students.tsx`, `students.$studentId.tsx`, `appointments.tsx`, `leads.tsx`, `front-desk.tsx`, `register.tsx`, `intake.tsx`, `intake.$studentId.tsx`
- `src/components/portal/DocumentsQueue.tsx`, `ApplicationsPipeline.tsx`, `FinanceDesk.tsx`, `StudentProfileWorkspace.tsx`, `OffersVisaWorkspace.tsx`, `TaskOperationsCenter.tsx`, `ReportsAnalytics.tsx`, `ActivityAuditLog.tsx`, `ActionRequiredDocs.tsx`

### Admin

- `src/routes/admin/dashboard.tsx`, `students.tsx`, `applications.tsx`, `appointments.tsx`, `documents.tsx`, `leads.tsx`, `consultants.tsx`, `universities.tsx`, `programs.tsx`, `scholarships.tsx`, `finance.tsx`, `hr.tsx`, `marketing.tsx`, `operations.tsx`, `reports.tsx`, `audit-logs.tsx`, `notifications.tsx`, `settings.tsx`, `leaderboard.tsx`, `import-export.tsx`, `website.tsx`, `blog.tsx`
- `src/components/portal/AdminAccountManagement.tsx`, `AdminPermissionMatrix.tsx`
- `src/components/blog/BlogPostEditorPage.tsx`, `ArticleEditor.tsx`

### Reports and visual evidence

- `FRONTEND_AUDIT_REPORT.md`
- `FRONTEND_ENHANCEMENT_REPORT.md`
- `FRONTEND_VISUAL_QA_REPORT.md`
- `docs/qa/frontend-visual/before/` and `docs/qa/frontend-visual/after/`

## Routes enhanced

| Surface | Routes / modules |
| --- | --- |
| Public | `/`, `/about`, `/services`, `/destinations`, `/success-stories`, `/contact`, `/universities`, `/programs`, `/scholarships`, `/student-visa`, `/blog`, `/blog/$slug`, `/resources`, `/privacy`, `/terms` |
| Auth | `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/change-password` |
| Student | `/student/dashboard`, `/applications`, `/documents`, `/appointments`, `/notifications`, `/profile` |
| Staff | `/staff/dashboard`, `/students`, `/students/$studentId`, `/appointments`, `/leads`, `/applications`, `/documents`, `/front-desk`, `/register`, `/intake` |
| Specialty shells | HR, Marketing, Operations, Finance/Banking, shared workspaces |
| Admin | `/admin/dashboard` plus roster, pipeline, documents, catalog, finance, CMS, reports, settings, users-roles, audit logs, notifications |

Workflow outcomes, confirmation gates, and read-only registries were left in place. Destructive actions still use the existing `window.confirm` or typed confirmation flows.

## Design changes

### Brand and type

Navy, royal, bright, surface, success/warning/danger tokens stayed. Display type remains Fraunces. UI type remains Manrope. Spacing still uses `container-page` and `section-y`. Destinations and contact now use `section-y`.

### Controls

- Default / large / icon buttons: 44px
- Compact `sm` buttons: 40px
- Inputs, selects, and `field-control`: 44px
- Auth password toggle: 44×44
- Portal sidebar/menu icon buttons: 44px
- `ErrorState` Retry: `min-h-11`

### Public site

- Homepage inserts why-us, carousel, scholarships teaser, honest visa band, and FAQ accordion after the existing hero, trust, destinations, services, process, stories, and consultation blocks.
- CMS visibility flags still apply where the homepage already used them.
- Why-us falls back to published `whyUs` facts. Scholarships keep “confirm eligibility and deadlines with a consultant.” Visa copy: “Your visa, prepared properly” and “We do not guarantee visa outcomes.”
- Header search is available from `xl` upward. Mobile drawer adds an Explore catalog list: Universities, Programs, Scholarships, Student Visa, Blog, Resources.
- Footer adds a catalog strip with the same routes.
- Catalog query failures now show `ErrorState` with Retry on universities, programs, scholarships, and blog listing.
- Blog articles use local `article-body` styles. `@tailwindcss/typography` was not added.

### Auth

- Form title is a visible `h1` on mobile and desktop.
- Password show/hide control is 44px.
- Recovery screens and validation behaviour are unchanged.

### Portals

- Query failures are distinguished from empty lists on student appointments and related desks.
- Shared workspaces and admin lists gained Retry where a refetch exists.
- Admin roster stages use `StatusBadge`.
- Loading copy on website/blog/admin desks uses `LoadingRows`.
- Register/intake and several admin/staff filters use 44px controls.
- Admin dashboard still prints authorized live aggregates, including zeros.

### Honesty preserved

Published claims remain as written: 2,000+ universities, 26+ countries, 250+ students guided, SECP Registered. Sample-catalog notices, office/contact facts, and privacy/terms owner-review placeholders were kept. Success stories still avoid fabricated student photography.

## Motion changes

No Framer Motion or GSAP was added. Existing `tw-animate-css`, `gr-enter`, and `gr-motion*` utilities were reused.

- Homepage hero content and why-us cards use `gr-enter`.
- Journey progress width uses `gr-progress` and drops the width transition under `prefers-reduced-motion`.
- University carousel hides Pause and switches to a static horizontal list when reduced motion is requested.
- Auth shell entrance still respects `motion-reduce:animate-none`.
- Global reduced-motion kill remains in `src/styles.css`.

Motion stays in the 150–250ms range. Tables do not animate per row. Scroll position is not jacked.

## Test results

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** (exit 0) |
| `npm test` (Vitest) | **PASS** — 121 files, **655 passed** |
| `npm run lint` | **PASS** (exit 0) |
| `npm run build` | **INCOMPLETE** — exit 0; client assets yes; `.output/server/index.mjs` **False** |
| `npx playwright test --project=chromium` | **144 passed / 0 failed / 12 skipped** of 156 discovered; 23.2m; Mode A (`npm run dev:e2e` on `http://127.0.0.1:3000`) |

Phase 3 Chromium baseline was also 144 / 0 / 12. Suite composition is unchanged from that baseline.

### Playwright suite breakdown

| Suite | Result |
| --- | --- |
| `e2e/admin/portal.spec.ts` | 25 passed |
| `e2e/auth/password-recovery.spec.ts` | 3 passed, 1 skipped |
| `e2e/auth/sign-in.spec.ts` | 16 passed |
| `e2e/public/pages.spec.ts` | 20 passed |
| `e2e/responsive/viewports.spec.ts` | 31 passed |
| `e2e/security/access.spec.ts` | 10 passed, 1 skipped |
| `e2e/staff/accounts.spec.ts` | 3 passed, 1 skipped |
| `e2e/staff/counsellor.spec.ts` | 18 passed |
| `e2e/staff/front-desk.spec.ts` | 4 passed, 1 skipped |
| `e2e/staff/specialty-blocked.spec.ts` | 5 passed, 8 skipped |
| `e2e/student/portal.spec.ts` | 9 passed |

Skipped tests remain the Phase 3 credential / inbox blockers: password-recovery inbox chain, password-reset email E2E, Accounts authenticated smoke, Front Desk authenticated smoke, Admission / HR / Digital / Ops / Manager smokes, and the FD → fee → student lifecycle.

An earlier Chromium attempt is **not** acceptance evidence. It failed immediately because the sandbox `PLAYWRIGHT_BROWSERS_PATH` had no Chromium binary. The completed run used the local Playwright cache at `%LOCALAPPDATA%\ms-playwright`.

## Performance notes

- No new runtime animation library or typography plugin was added.
- Homepage restoration adds existing carousel, scholarship cards, and FAQ markup below the fold. First viewport still shows hero, stats, and trust.
- Catalog Retry avoids full-page reloads after a failed query.
- Header search from `xl` adds a compact control on laptop widths without changing routes.
- Production client chunks were emitted. SSR/Nitro server output was not. Local Vite DEV remains the verified runtime for this phase.

## Remaining issues

1. **Production build incomplete.** `.output` contains `public` assets only. `.output/server/index.mjs` is missing. Client assets are not a production pass.
2. **Specialty authenticated desks blocked.** Front Desk, Accounts, Admission, HR, Marketing, Ops, and Manager still need owner env credentials. Counsellor visits to `/staff/front-desk` redirect to `/staff/dashboard`.
3. **Local CMS schema not ready.** Website and blog admin show setup-required states. Retry is present when those queries fail.
4. **`FilterToolbar` remains unused.** Desks align filters with `field-control` / `h-11` locally instead of mounting the shared toolbar.
5. **Some compact table actions stay under 44px.** Finance ledger post/void buttons still use `h-8` inside dense rows. `sm` buttons are 40px.
6. **Admin roster table scrolls horizontally at 390px.** Stage chips are visible after scroll; the table is not restacked into cards.
7. **Header search is still hidden below `xl`.** Drawer search remains available on smaller widths.
8. **Website route reconstruction.** After an earlier working-tree reset, `src/routes/admin/website.tsx` was restored from HEAD plus the Phase 3 `portal-error-message` import, `LoadingRows`, and Retry. Extra uncommitted website edits from before that reset could not be recovered from local history.
9. **Google ratings remain unpublished.** Do not mount `GoogleReviewsSection` until a verified rating exists.
10. **Release blockers outside this phase** still apply: owner SQL/RLS apply, live IDOR checks, and Vercel/server output.

## Verdict

| Question | Answer |
| --- | --- |
| Local frontend quality after Phase 4 UI work and green static/E2E gates | **CONDITIONAL GO** |
| Production deploy sign-off | **NO-GO** |

CONDITIONAL GO means the public site and demo student / counsellor / admin portals are visually and functionally coherent for local review. Production deploy remains blocked by the missing server entry and the existing specialty / staging / security release gates.
