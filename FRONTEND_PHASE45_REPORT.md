# GlobalRoots — Phase 4.5 Residual Frontend Evolution Report

**Date:** 2026-12-22  
**Scope:** Residual presentation work on the Phase 4 baseline. Public marketing motion via `motion`. Portal polish stays on CSS.  
**Out of scope:** schema, RLS, auth, permissions, route URLs, invented claims, Google ratings, commit, push, and production deploy.

## Executive summary

Phase 4.5 kept the navy / royal / bright language, Fraunces + Manrope, PortalShell, AuthShell, and the six-link header. Shared tokens now include raised/overlay elevation and 150/200/250ms durations. `StatCard` default accents map to brand-safe tones. Public pages gained SSR-safe `Reveal` / `Stagger` helpers with `reducedMotion="user"`. Priority desks adopted `FilterToolbar`, Finance post/reverse actions use `sm` (40px), intake/leads selects use `field-control`, and the admin roster hides secondary columns on small screens.

Static gates stayed green: TypeScript, Vitest **655 / 655**, and lint. `npm run build` exited 0 and emitted `.output/public`, while `.output/server/index.mjs` is still absent.

A follow-up Chromium run on 2026-12-23 00:12–00:31 PKT completed all 156 list-reporter lines: **144 ok / 0 failed / 12 skipped**. That matches the Phase 4 baseline. The trailing Playwright summary line and HTML report were not persisted, so the count is taken from the per-test list in `docs/qa/frontend-visual/phase45/playwright-chromium.txt`. Specialty skips are not claimed as passed.

**Verdict:** **CONDITIONAL GO** for local frontend residual quality (visual, static gates, and Chromium list results). **NO-GO** for production deploy because `.output/server/index.mjs` is still absent.

## Locked decisions honoured

1. `motion` is imported only from public marketing helpers and public routes. Portals were not wrapped in `AnimatePresence`.
2. Shells from Phase 4 were not redone.
3. No schema, RLS, auth, permission, or route-URL changes. No invented claims or Google ratings. No commit, push, or deploy.

## Improvements

### Tokens and KPI chrome

- `src/styles.css`: `--shadow-raised`, `--shadow-overlay`, `--duration-fast/base/slow` (150/200/250ms), existing `--ease-premium`.
- `StatCard` tones prefer navy / royal / bright plus success/warning/danger softs. Legacy `purple` / `indigo` / `cyan` aliases remain typed but render brand-safe colours.

### Public motion

- Added dependency `motion` (`^15.0.3`).
- New `src/components/site/motion.tsx`: `PublicMotionRoot` (`LazyMotion` + `domAnimation` + `MotionConfig reducedMotion="user"`), mount-gated `Reveal` / `Stagger` / `StaggerItem`, `HeroMotion`.
- `SiteLayout` wraps public chrome in `PublicMotionRoot` and uses `HeroMotion` on `PageHero`.
- Applied on `/`, `/about`, `/services`, `/destinations`, `/success-stories`, `/contact`, `/universities`, `/programs`, `/scholarships`, `/student-visa`, `/resources`, `/blog`, `/blog/$slug`, `/privacy`, `/terms`.
- Reduced-motion check on `/`: `prefers-reduced-motion: reduce`, hero `h1` and why-us `h2` computed opacity `1`.

### Portal residuals (CSS only)

- `FilterToolbar` mounted on Applications, Documents, Reports, Activity, and staff students.
- Applications pipeline KPIs use `StatCard`. Admission report tiles now use linked `StatCard`s and keep the same destinations.
- FinanceDesk Post/Reverse no longer use `h-8`; they use `size="sm"`.
- Staff intake/leads compact selects lifted to `field-control`.
- Admin students roster: progressive column hide; destination/intake secondary line under the name; Stage/`StatusBadge` stays visible at 390px. Some stage labels still truncate inside the chip.

## Files changed in this phase

**Dependency:** `package.json`, `package-lock.json` (`motion`).

**Shared:** `src/styles.css`, `src/components/common.tsx`, `src/components/site/SiteLayout.tsx`, `src/components/site/motion.tsx`.

**Public routes:** `src/routes/index.tsx`, `about.tsx`, `services.tsx`, `destinations.tsx`, `success-stories.tsx`, `contact.tsx`, `universities.tsx`, `programs.tsx`, `scholarships.tsx`, `student-visa.tsx`, `resources.tsx`, `blog.tsx`, `blog_.$slug.tsx`, `privacy.tsx`, `terms.tsx`.

**Portal:** `ApplicationsPipeline.tsx`, `DocumentsQueue.tsx`, `ReportsAnalytics.tsx`, `ActivityAuditLog.tsx`, `FinanceDesk.tsx`, `src/routes/admin/students.tsx`, `src/routes/staff/students.tsx`, `src/routes/staff/leads.tsx`, `src/routes/staff/intake.tsx`.

**Evidence:** `FRONTEND_PHASE45_AUDIT.md`, `docs/qa/frontend-visual/phase45/before/`, `docs/qa/frontend-visual/phase45/after/`.

The working tree still contains earlier uncommitted Phase 3/4 files. This report records Phase 4.5 residual surfaces only.

## Responsive and a11y notes

Checked representative pages at 360 / 390 / 768 / 1366 / 1440 / 1920.

| Viewport | Evidence | Result |
| --- | --- | --- |
| 1920×1080 | `after/p45-after-home-1920.png` | Pass. No page-level overflow. |
| 1440×900 | home, services, student dashboard, admin students | Pass. Header search visible. |
| 1366×768 | `after/p45-after-home-1366.png` | Pass. Six-link header intact. |
| 768×1024 | `after/p45-after-home-768.png` | Pass. Hamburger header, no overflow. |
| 390×844 | home, services, student dashboard, admin students | Pass for layout. Admin roster shows Case / Name / Stage without relying only on horizontal scroll. Stage chips can truncate. |
| 360×800 | `after/p45-after-home-360.png` | Pass. Hero CTAs stack. Stats wrap. No page overflow. |

Student dashboard 390 recheck: Hello Ayesha, live fee/counsellor/application values, no horizontal overflow.

Local `/universities` rendered the existing empty-catalog state during this QA pass. No catalog rows were invented.

## Test results

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** (exit 0) |
| `npm test` (Vitest) | **PASS** — 121 files, **655 passed** |
| `npm run lint` | **PASS** (exit 0) |
| `npm run build` | **INCOMPLETE** — exit 0; `.output/public` present; `.output/server/index.mjs` **absent** |
| `npx playwright test --project=chromium` | **144 ok / 0 failed / 12 skipped** (156 discovered, ~19.1m) |

### Playwright notes

- Local browsers: `%LOCALAPPDATA%\ms-playwright`. Mode A server at `http://127.0.0.1:3000`.
- Evidence: `docs/qa/frontend-visual/phase45/playwright-chromium.txt` (list reporter, tests 1–156).
- Counted from per-test lines: **144** `ok`, **12** skipped (`-`), **0** failed.
- The trailing `144 passed` summary line and `playwright-report/` were not persisted after the last `ok 156` line. The shell exit code was 0.
- Skipped tests remain the same inbox / env-gated specialty / lifecycle cases as Phase 4. They are **not** passed.
- Earlier incomplete attempts and 156-skipped HTML reports are discarded as acceptance evidence.

## Remaining issues

1. **Playwright trailing artifacts incomplete.** List lines show 144 / 0 / 12, but the official summary line and HTML report were not saved.
2. **Production build incomplete.** `.output/server/index.mjs` is still missing.
3. **Admin roster stage chips truncate at 390px.** Stage is visible; long labels clip.
4. **Header search remains hidden below `xl`.** Drawer search remains.
5. **Specialty authenticated E2E** still blocked without owner credentials.
6. **Google ratings remain unpublished.**
7. **Before screenshot gap:** `phase45/before/` has no `/services` 390 capture. After 390 services was captured.
8. Release blockers outside this phase still apply: owner SQL/RLS apply, live IDOR checks, Vercel/server output.

## Explicit non-goals left untouched

- PortalShell desktop collapse / icon rail
- Google reviews mount
- Nitro SSR server emit fix
- Specialty authenticated E2E without credentials

## Verdict

| Question | Answer |
| --- | --- |
| Local residual frontend quality after tokens, public motion, portal polish, and green tsc/Vitest/lint | **CONDITIONAL GO** |
| Chromium Playwright counted baseline for Phase 4.5 | **144 / 0 / 12** from list lines; summary/HTML artifacts missing |
| Production deploy sign-off | **NO-GO** |
