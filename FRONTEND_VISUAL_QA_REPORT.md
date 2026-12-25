# GlobalRoots — Frontend Visual QA Report (Phase 4)

**Date:** 2026-12-22  
**Runtime:** local Vite DEV at `http://127.0.0.1:3000` (`npm run dev:e2e`)  
**Auth used:** DEV demo student `ayesha@globalroots.pk`, counsellor `consultant@globalroots.pk`, admin `admin@globalroots.pk`  
**Screenshots:** `docs/qa/frontend-visual/before/` and `docs/qa/frontend-visual/after/`

## Executive summary

Representative public, auth, student, staff, and admin pages were captured before and after Phase 4 at 1440 and 390. Extra homepage checks covered 1366×768, 768×1024, and 360×800. The six-link header, brand colours, and published claims stayed. Restored homepage sections, catalog discovery, Retry recovery, status chips, and mobile auth heading were verified in the browser.

Chromium Playwright later passed **144 / 0 / 12**, including 31 responsive viewport checks. Front Desk authenticated UI remains blocked without specialty credentials.

**Verdict:** **CONDITIONAL GO** for local visual quality. **NO-GO** for production deploy while `.output/server/index.mjs` is missing.

## Viewports checked

| Viewport | Evidence | Result |
| --- | --- | --- |
| 1440×900 | After screenshots + Playwright `desktop-1440` | Pass. Header search visible. No page-level overflow on representative routes. |
| 1366×768 | `after/qa-home-1366.png` + Playwright `laptop-1366` | Pass. Search icon visible at `xl`. Six-link header intact. |
| 768×1024 | `after/qa-home-768.png` | Pass. Compact header, hamburger, why-us heading visible below the fold. |
| 390×844 | After screenshots + Playwright mobile checks | Pass for layout. Admin roster table still scrolls horizontally. |
| 360×800 | `after/qa-home-360.png` | Pass. Hero CTAs stack. Stats wrap to two columns. No horizontal page overflow. |

## Before / after representative pages

| Page | 1440 before → after | 390 before → after | Visual notes |
| --- | --- | --- | --- |
| `/` | `before-home-1440.png` → `after-home-1440.png` | `before-home-390.png` → `after-home-390.png` | First viewport still shows the same hero, stats, and trust claims. Search is now present at 1440. Restored sections live below the fold; FAQ capture is `after-home-faq-1440.png`. |
| `/contact` | `before-contact-1440.png` → `after-contact-1440.png` | `before-contact-390.png` → `after-contact-390.png` | Office, phone, WhatsApp, email, and hours unchanged. Form and section rhythm use the shared page spacing. |
| `/sign-in` | `before-signin-1440.png` → `after-signin-1440.png` | `before-signin-390.png` → `after-signin-390.png` | Mobile form title is the page `h1`. Password toggle is a 44px target. Recovery links remain. |
| `/student/dashboard` | `before-student-dashboard-1440.png` → `after-student-dashboard-1440.png` | `before-student-dashboard-390.png` → `after-student-dashboard-390.png` | Demo student Ayesha. Live profile, fee gate, counsellor, applications, and journey stage. No fabricated progress. |
| `/staff/dashboard` | `before-staff-dashboard-1440.png` → `after-staff-dashboard-1440.png` | `before-staff-dashboard-390.png` → `after-staff-dashboard-390.png` | Counsellor workbench keeps assigned-student counts, follow-ups, and operational actions. |
| `/staff/front-desk` | `before-staff-front-desk-blocked-1440.png` → `after-staff-front-desk-blocked-1440.png` | `before-staff-front-desk-blocked-390.png` → `after-staff-front-desk-blocked-390.png` | Front Desk demo credentials unavailable. Counsellor visit redirected to `/staff/dashboard`. |
| `/admin/dashboard` | `before-admin-dashboard-1440.png` → `after-admin-dashboard-1440.png` | `before-admin-dashboard-390.png` → `after-admin-dashboard-390.png` | Authorized live aggregates, including zeros. Quick links remain. |
| `/admin/students` | `before-admin-students-1440.png` → `after-admin-students-1440.png` | `before-admin-students-390.png` → `after-admin-students-390.png` | Stage cells now use `StatusBadge` chips. 390px table still requires horizontal scroll. |

## Homepage restoration checks

Verified on the running local site:

- Why-us section uses published facts and the confirm-with-consultant note.
- Partnered-university carousel uses existing honesty copy. Reduced-motion mode hides Pause and lists logos.
- Scholarships teaser keeps sample/confirm language.
- Visa band reads “Your visa, prepared properly” and “We do not guarantee visa outcomes.”
- FAQ accordion expands. Capture: `docs/qa/frontend-visual/after/after-home-faq-1440.png`.
- Google star ratings are absent.
- Hero, 2,000+ / 26+ / 250+ / SECP stats, and trust strip remain.

## Navigation, search, and discovery

- Desktop header still exposes the six primary links plus Free Consultation and Sign In.
- CMS may label Destinations as “Study Destinations”; Playwright still finds a Destinations link.
- Header search is visible at 1366 and 1440.
- Below `lg`, hamburger opens the drawer. Drawer Explore links reach Universities, Programs, Scholarships, Student Visa, Blog, and Resources.
- Footer catalog strip repeats those catalog routes.

## Portal and auth checks

- Sign-in mobile `h1` is visible in `after-signin-390.png`.
- Student dashboard keeps fee-gate copy and journey tracker language.
- Counsellor dashboard keeps follow-up and student-attention actions.
- Admin students roster shows labelled status chips instead of raw stage text.
- Admin website and blog still show setup-required CMS states in this local environment.
- Destructive admin confirmations remain in source, including typed or `window.confirm` gates.

## Accessibility and motion

| Check | Result |
| --- | --- |
| Primary buttons / icon buttons | 44px on shared button, auth toggle, portal menu, Retry |
| Compact `sm` buttons | 40px; remaining dense table actions noted below |
| Keyboard / focus | Header and drawer links keep visible focus rings. FAQ triggers are `min-h-11`. Tab order on homepage reached consultation controls. |
| Current page | Header and drawer active links set `aria-current="page"`. |
| Contrast | Navy text on white, navy hero, and royal labels remain the existing brand pairings. |
| Reduced motion | Global kill remains. Carousel Pause hidden. `gr-progress` width transition disabled. |
| Labels | Auth email/password labels unchanged. |

## Overflow and long pages

Browser inspection of representative public and portal pages at the five target widths found no page-level horizontal overflow. Long surfaces still scroll vertically: homepage FAQ/consultation, contact form, and admin roster. The admin students table is the remaining in-table horizontal scroll at 390px.

## Test results supporting visual QA

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS |
| Vitest | 655 passed |
| `npm run lint` | PASS |
| Playwright Chromium | 144 passed / 0 failed / 12 skipped |
| Responsive suite | 31 passed |
| `npm run build` | Client assets emitted; `.output/server/index.mjs` absent |

## Remaining visual issues

1. Admin roster at 390px still scrolls horizontally rather than stacking into cards.
2. Finance ledger compact row actions remain 32px (`h-8`) inside dense tables.
3. Header search stays hidden below `xl`; smaller widths use drawer search.
4. Front Desk authenticated layout could not be captured with specialty credentials.
5. Local CMS modules still render setup-required states instead of published editorial lists.
6. Production SSR output is missing, so visual QA on a production build was not possible.

## Verdict

**CONDITIONAL GO** for local frontend visual quality of the public site and demo student / counsellor / admin portals.

**NO-GO** for production deploy sign-off until the server build emits `.output/server/index.mjs` and the remaining specialty, CMS, and release blockers are cleared.
