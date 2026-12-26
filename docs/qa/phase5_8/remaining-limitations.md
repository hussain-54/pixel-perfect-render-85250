# Phase 5.8 Remaining Limitations

**Date:** 2026-12-26

Statuses: PASS / PARTIAL / BLOCKED — SUPABASE / NOT TESTED / NOT APPLICABLE

---

## Non-Supabase limitations

| Item | Status | Notes |
| --- | --- | --- |
| Demo appointment mutations | PASS | They fail closed with a live-plane error. Demo cannot persist a new slot. |
| Demo document preview of a real private file | PARTIAL | UI is present. Demo rows have no private Storage object, so preview honestly reports that no private file is available. |
| Demo finance / CMS / settings saves | PASS | These remain fail-closed or disabled rather than fabricating success. |
| In-process task scheduler | PARTIAL | Runs only while the Node server process is alive. Vercel skips that timer. |
| Public marketing stats | NOT APPLICABLE | Existing static copy such as homepage stats was not rewritten and no new claims were added. |
| CMS SEO overlay | PARTIAL | Published title/description can update after hydration. Crawlers that only read the initial HTML still see the static route head until CMS content is published and a server head overlay is added later. |
| Firefox / WebKit E2E | NOT TESTED | This phase used Chromium only. |
| Full 158-test Chromium suite | See `test-results.md` | Relevant Chromium plus security/responsive/specialty unauthenticated coverage was the Phase 5.8 target. |

---

## Supabase and external infrastructure

All live persistence, RLS, Storage, email/push, Preview login, unique-index apply, and Vercel scheduler items remain **BLOCKED — SUPABASE** or owner-infrastructure blocked. Details are in `deferred-supabase-items.md`.

---

## Git / release

| Item | Status |
| --- | --- |
| `main` unmodified at `69f6ced875091a6997010eed3f3c651d604abfa3` | Required |
| Production deploy | NOT APPLICABLE — not performed |
| Database migrations | NOT APPLICABLE — not applied |
| New secrets | NOT APPLICABLE — none added |
