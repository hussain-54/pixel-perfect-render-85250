# Phase 5.5 Regression Report

**Date:** 2026-12-26  
**Local verification is not live Preview verification.**

Statuses: PASS / FAIL / BLOCKED / NOT TESTED / NOT COMPLETED / DEFERRED

---

## 1. Quality gates

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** |
| `npm run lint` | **PASS** |
| Targeted `src/lib/phase55-regression.test.ts` | **PASS** — 5 tests |
| `npm test` | **PASS** — 130 files, 720 tests |
| First agent `npm run build` | False exit 0; `.output/server/index.mjs` missing. Not counted as PASS |
| WMI/`cmd.exe` `npm run build` after honesty fixes | **PASS** |
| `node scripts/assert-production-build.mjs` | **PASS** — `.output/server/index.mjs` 71734 bytes, mtime `2026-12-26T01:08:21+05:00` |
| `.output/nitro.json` | Present |
| First agent Playwright Chromium | False exit 0 with empty stdout. Not counted |
| WMI Chromium Playwright with system Chrome | **PASS** — 146 passed, 12 skipped, 39.5m |
| Targeted finance/student Playwright after export fix | **PASS** — 2 tests |
| Specialty authenticated E2E | **BLOCKED** — 12 skipped tests, including env-gated desks and lifecycle |
| Firefox / WebKit | **NOT TESTED** |
| Live JWT / RLS / RPC | **NOT TESTED** |
| Staging SQL apply | **DEFERRED** |

Skipped Playwright cases were inbox recovery, password-reset email, Accounts authenticated smoke, Front Desk authenticated dry-run, specialty desk smokes, and FD→fee→student lifecycle.

---

## 2. Local public regression

| Check | Result |
| --- | --- |
| `/`, `/about`, `/contact`, `/programs`, `/universities`, `/scholarships`, `/resources`, `/blog`, `/services`, `/sign-in` | HTTP 200 |
| Homepage stats | `2,000+` / `30+` / `500+` |
| Scholarships browser | Honest `No published scholarships` |
| Blog browser | `No articles yet`; no fabricated posts |
| Playwright public routes and consultation validation | **PASS** |
| Responsive smoke 1440 / 1366 / 768 / 390 / 360 | **PASS** |

Scholarship empty-state copy appears after client render. SSR HTML did not include `No published scholarships`.

---

## 3. Local portal / CMS / documents

| Check | Result |
| --- | --- |
| Demo admin `/admin/website` | Setup required; counts `—`; live-plane note; migration filename hidden |
| Demo admin `/admin/blog` | Counts `—`; article list unavailable copy; migration filename hidden |
| Demo admin `/admin/documents` | Demo registry rows only |
| Demo student `/student/documents` | No requirements yet; private-storage copy |
| Live signed document URLs | **NOT TESTED** |
| Live Storage upload | **NOT TESTED** |
| Demo notifications vs documents-on-file `0` | Observed inconsistency; not rewritten |

---

## 4. Preview regression

Authenticated `vercel curl` first covered the Phase 5.4 Preview, then the Ready `phase-5-5` Preview for `a780976`:

| Check | Result |
| --- | --- |
| Phase 5.4 public routes listed in the protection report | **PASS** for HTTP status |
| `phase-5-5` Preview `/`, `/about`, `/sign-in`, `/contact`, `/programs`, `/universities`, `/scholarships`, `/resources` | HTTP 200 |
| `phase-5-5` homepage title and stats | `Global Roots Consultants \| Global Education & Visa Consultants`; `2,000+` / `30+` / `500+` present |
| `/sign-in` title | `Sign In — Global Roots Consultants` |
| `/blog` | 307 to `/blog?category=&q=&page=1` |
| `/blog` follow URL | HTTP 200; title `Blog — Global Roots Consultants` |
| Portal redirects without an app session | **PASS** — `/admin/dashboard`, `/admin/hr`, `/admin/finance`, `/staff/dashboard`, `/student/dashboard` 307 to matching sign-in |
| Preview client bundle after `phase-5-5` deploy | project-host count 0; documented host absent |
| Later Ready Preview for `ab6942f` | authenticated `/` and `/sign-in` HTTP 200; homepage stats present; `/admin/hr`, `/admin/finance`, `/student/dashboard` 307 to sign-in; host count 0 |
| Interactive Preview | **BLOCKED** |
| Live Preview auth / HR / Finance / Storage | **BLOCKED** / **NOT TESTED** |

Local Mode A remains the only plane where Phase 5.5 honesty fixes were exercised interactively.
