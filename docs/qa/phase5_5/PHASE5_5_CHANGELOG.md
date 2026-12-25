# Phase 5.5 Changelog

**Date:** 2026-12-26  
**Branch:** `phase-5-5` from `phase-5-4` at `6c1fb41`

## Honesty / fail-closed

- Banking desk statements, tax, and asset KPIs show `—` when the live data plane is missing, with copy that the figures are unavailable rather than a zero-balance ledger.
- Website CMS overview counts show `—` when schema is not ready. The CMS migration filename is hidden when the note is a live-plane requirement.
- Blog dashboard counts show `—`. Recently-updated copy says the article list is unavailable until the live data plane is connected. The blog migration filename is hidden for the live-plane note.
- University fee queue throws `University fee queue requires the live data plane.` instead of returning `[]` for demo sessions.
- University export/create/claim controls stay hidden while the university queue is in error.
- Signup fee export no longer returns an empty successful CSV for demo sessions. It throws `Signup fee export requires the live data plane.`
- Signup export buttons stay hidden while the signup queue is in error.

## Tests

- `src/lib/phase55-regression.test.ts`

## Not changed

- Production `main`
- Production deploy
- Deployment Protection
- Preview environment variables
- RLS / auth grants
- SEO canonical origin
- Demo notification copy inconsistency
- Remote SQL / migrations
