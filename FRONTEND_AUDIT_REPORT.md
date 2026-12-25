# GlobalRoots — Frontend Audit Report (Phase 4)

**Date:** 2026-12-22  
**Scope:** Source inspection of public, auth, student, staff, specialty, and admin surfaces.  
**Not done in this audit file:** implementation. Changes follow this report.

This is an evolution of the existing GlobalRoots design, not a rebrand. Navy / royal / bright tokens, Manrope + Fraunces, and the PNG lockup stay.

## Design read

Premium international education consultancy plus enterprise SaaS portals. Marketing pages can be more editorial. Portal desks stay utilitarian and dense enough for daily operations.

## Brand foundation to preserve

| Element | Current source |
| --- | --- |
| Logo | `public/brand/global-roots-logo.png` via `src/components/Logo.tsx` |
| Colour | `src/styles.css` — navy, royal, bright, surface, success/warning/danger |
| Type | Manrope UI, Fraunces display, loaded from Google Fonts in `src/routes/__root.tsx` |
| Motion | `tw-animate-css` + `gr-motion*` / `gr-enter`; global `prefers-reduced-motion` kill |
| Public chrome | `SiteLayout`, six-link `Header`, footer, WhatsApp float |
| Portal chrome | Shared `PortalShell` for student, staff, and admin |

Do not invent ratings, partnerships, student numbers, accreditations, or testimonials. Existing published claims stay as written: 2,000+ universities, 26+ countries, 250+ students guided, SECP Registered.

## Confirmed product decisions

1. Keep the six-link header. Improve footer, search, and in-page discovery. Do not wire mega menus into the header.
2. Restore homepage sections that already have real data: why us, university carousel, scholarships teaser, visa band, FAQ.
3. Do not show Google star ratings. `GoogleReviewsSection` currently paints five filled stars even when no verified rating exists.

## Highest-impact findings

### P1 — Public trust and conversion

| ID | Finding | Evidence | Impact |
| --- | --- | --- | --- |
| A1 | Homepage omits existing proof sections | `src/routes/index.tsx` renders hero, trust, destinations, services, process, stories, consultation only. `UniversityLogoCarousel`, `whyUs`, `featuredScholarships`, and `faqs` already exist. | Visitors miss partner proof, funding teasers, visa path, and common questions. |
| A2 | Catalog routes are hard to discover | Header is the audit six-link set in `src/data/navigation.ts`. Programs, universities, scholarships, visa, blog, and resources are mainly footer links. | High-intent visitors have a longer path to catalog pages. |
| A3 | Search is late on desktop | `SiteSearch` is `hidden 2xl:inline-flex`. Drawer search submits to `/universities?q=` only. | Tablet/laptop users lack header search. |
| A4 | Honesty risk if reviews are mounted unchanged | `GoogleReviewsSection` always renders five filled stars. `googleBusiness.placeId` is unset. | Do not mount this section until ratings are verified. |

### P1 — Portal recovery and status language

| ID | Finding | Evidence | Impact |
| --- | --- | --- | --- |
| B1 | Query failures can look like empty lists | Student appointments and dashboard documents lack dedicated error branches. Staff appointments have no `isError` path. | Users cannot tell “no records” from “load failed”. |
| B2 | Many admin/workspace errors have no Retry | Admin documents, applications, appointments, leads, consultants, audit logs; `DocumentsQueue`, `FinanceDesk`, `ReportsAnalytics`. | Recoverable failures force a full reload. |
| B3 | Status language is uneven | `StatusBadge` is canonical, but finance ledger, admin roster, tasks, journey timeline, and some fee labels print raw or replaced snake_case. | Students and staff read inconsistent state language. |
| B4 | Loading copy is inconsistent | Finance: “Loading the books…”. Website/blog: “Please wait…”. Shared `LoadingRows` exists. | Desks feel unfinished and slower than they are. |

### P2 — Shared system consistency

| ID | Finding | Evidence | Impact |
| --- | --- | --- | --- |
| C1 | Filter/select controls are copied | `FilterToolbar` is unused. Local `selectClass` heights are `h-9` or `h-11`. Inputs are `h-11`. Buttons are `h-10`. | Forms and toolbars do not share one control rhythm. |
| C2 | KPI tiles diverge | `StatCard` is shared, but pipeline uses `WorkspaceKpi` and some desks use `rounded-xl` tiles. | Dashboards look like separate products. |
| C3 | Admin headers are less compact than desks | Student/staff use compact `PageHeader`. Several admin modules use larger headers or custom title rows. | Admin chrome is taller and less consistent. |
| C4 | Public spacing and cards drift | `/destinations` and `/contact` use `py-10 md:py-14` instead of `section-y`. Stories, catalogs, and destination cards are different families. | Interior pages feel assembled, not designed as one site. |
| C5 | Blog article typography is incomplete | `blog_.$slug.tsx` uses `prose` classes. `@tailwindcss/typography` is not installed. | Long articles lack a reliable reading rhythm. |

### P2 — Accessibility and touch

| ID | Finding | Evidence | Impact |
| --- | --- | --- | --- |
| D1 | Auth mobile heading | Brand `h1` sits in the desktop-only aside. Form title is `h2`. | Small screens can lack a visible page `h1`. |
| D2 | Touch targets under 44px | Button `sm` is 36px, default 40px, some icon/share/social controls 32–36px. | Mobile portal and footer actions are tighter than the rest of the system. |
| D3 | Active nav lacks `aria-current` | Header/footer active state is class-only. | Screen-reader users get weaker current-page feedback. |
| D4 | Blog load heading clash | `PageLoadState` can add a second “Blog” `h1` under the page hero. | Duplicate headings during load. |
| D5 | Progress width motion | Journey/register/profile bars animate width without a local reduced-motion guard. Global reduce CSS exists, but width animation can still feel abrupt. | Motion-sensitive users need the bars to settle immediately. |

### P3 — Already stronger than average

- Skip link and `#main-content`.
- Mobile nav drawer: dialog semantics, focus trap, Escape, 44px close.
- Auth labels, `aria-invalid`, password toggle labels.
- Global `:focus-visible` ring.
- Success-story honesty copy and initials instead of fake student photos.
- Empty official social URLs stay hidden.
- Sample catalogue notices on programs/universities.
- Existing confirmation gates on delete, fee verify, document reject, archive, and import.

## Surface notes

### Public

Homepage is already a coherent shorter editorial page, but thinner than the CMS/data model. Interior pages share `PageHero` + `container-page` + `CtaBand` in most cases. Destinations reuse some regional photos; that reuse is already documented in `src/data/site.ts` and must not be papered over with invented country photography claims.

### Auth

Split layout is sound. Keep recovery states. Visual work is heading, control size, and consistency with marketing buttons.

### Student

Dashboard is relatively calm: compact header, KPI cards, next actions, journey tracker, snapshot tables. Remaining work is clearer status language, appointment/document error recovery, and empty/loading consistency.

### Staff and specialty

Counsellor and Front Desk dashboards are the densest screens. Shared workspaces already carry documents, applications, offers, tasks, reports, activity, and finance. Front Desk and Register add extra width caps. Do not hide operational controls to make these screens look quieter.

### Admin

Admin reuses `PortalShell` and several staff module pages. Read-only registries should stay read-only. Destructive actions must keep existing confirmation, including typed-email delete.

## Out of scope

- Database schema, RLS, auth logic, role definitions, route URLs.
- Fake dashboard metrics or demo values replacing live data.
- New animation libraries.
- Google star ratings or invented reviews.
- Mega-menu header IA.
- Production deploy. Local `npm run build` was incomplete in the previous verification and remains a separate release risk.

## Before screenshots

Captured on the local Vite server at `http://127.0.0.1:3000` before Phase 4 visual changes. Files live in `docs/qa/frontend-visual/before/`.

| Page | 1440 | 390 | Notes |
| --- | --- | --- | --- |
| `/` | `before-home-1440.png` | `before-home-390.png` | Hero and stats only in the first viewport. Why-us, carousel, scholarships, visa, and FAQ are absent. |
| `/contact` | `before-contact-1440.png` | `before-contact-390.png` | Office facts and consultation form present. |
| `/sign-in` | `before-signin-1440.png` | `before-signin-390.png` | Mobile form title is an `h2`; brand `h1` is desktop-only. |
| `/student/dashboard` | `before-student-dashboard-1440.png` | `before-student-dashboard-390.png` | DEV student demo session. |
| `/staff/dashboard` | `before-staff-dashboard-1440.png` | `before-staff-dashboard-390.png` | DEV counsellor demo session. |
| `/staff/front-desk` | `before-staff-front-desk-blocked-1440.png` | `before-staff-front-desk-blocked-390.png` | Front Desk demo credentials are not available. Counsellor visit redirected to `/staff/dashboard`. |
| `/admin/dashboard` | `before-admin-dashboard-1440.png` | `before-admin-dashboard-390.png` | DEV admin demo session. Live aggregates rendered as authorized zeros, not invented metrics. |
| `/admin/students` | `before-admin-students-1440.png` | `before-admin-students-390.png` | Roster table scrolls horizontally on a 390px viewport. Stage cells currently print text labels rather than `StatusBadge`. |

## Implementation order

1. Shared tokens, controls, status/empty/error primitives, shells.
2. Public + auth, including homepage restoration.
3. Student portal.
4. Staff and specialty desks.
5. Admin portal.
6. Restrained motion, then responsive and accessibility verification.
