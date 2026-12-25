# Phase 5.5 Environment Audit

**Date:** 2026-12-26  
**Rule:** Names and presence only. Secret values were not opened, copied, printed, or rotated. Production secrets were not copied into Preview.

Statuses: PASS / FAIL / BLOCKED / NOT TESTED / NOT COMPLETED / DEFERRED

---

## 1. Required application variables

From `.env.example` and source:

| Name | Role |
| --- | --- |
| `VITE_SUPABASE_URL` | Client/build-time Supabase URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Client/build-time publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` or alias `SUPABASE_SECRET_KEY` | Server-only; never `VITE_*` |
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` | Optional server aliases |
| `APP_ORIGIN` / `SITE_URL` / `VITE_APP_ORIGIN` | Auth recovery origin |
| `TASK_AUTOMATION_CRON_SECRET` | Optional external cron secret |
| Platform | `VERCEL`, `VERCEL_ENV`, `NODE_ENV` |

`VITE_*` values are inlined at build time. Changing Preview env requires a new Preview deployment.

---

## 2. Vercel environment listing

| Environment | Result |
| --- | --- |
| Preview | **No Environment Variables found** |
| Development | **No Environment Variables found** |
| Production names | `SUPABASE_SECRET_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` assigned to Production only |

Production values were not copied into this report. `APP_ORIGIN` is unset on the listed Production names.

---

## 3. Local workspace presence

`node scripts/probe-env-presence.mjs` (presence and length only):

| Name | Result |
| --- | --- |
| `VITE_SUPABASE_URL` | present |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | present |
| `SUPABASE_SERVICE_ROLE_KEY` | missing |
| `SUPABASE_SECRET_KEY` | missing |
| All `STAGING_*` JWT/email/password names | missing |
| Host | `gjasuvlqfofpvrqvvnyz.supabase.co` |

`.env.e2e` is absent. The documented host in `docs/testing/STAGING-TEST-ACCOUNTS.md` is the same project. That project was **not** confirmed disposable or isolated staging. Live mutations against it were not performed.

---

## 4. Preview client bundle

`vercel env ls preview` after the `phase-5-5` deploys still returned **No Environment Variables found**.

Authenticated fetch of Phase 5.4 and Phase 5.5 Preview `/assets/supabase-CzpwMZRG.js`, including the later Ready Preview for `ab6942f`, found:

| Check | Result |
| --- | --- |
| `https://<project>.supabase.co` host count | 0 |
| Documented host `gjasuvlqfofpvrqvvnyz.supabase.co` | absent |
| Library/source string `Supabase is not configured` | present |

Preview client auth is unconfigured. Combined with empty Preview env listing, live Preview sign-in cannot succeed until the owner sets isolated Preview credentials and redeploys.

---

## 5. Origin / SEO note

[`src/lib/seo.ts`](../../../src/lib/seo.ts) keeps `SITE_ORIGIN = "https://globalroots.pk"`. Production runtime falls back to that origin when `APP_ORIGIN` is unset. The user-facing Production domain is `globalrootsconsultants.com`. This mismatch is recorded. SEO was not rewritten in Phase 5.5.

---

## 6. Owner actions

1. Create or confirm an **isolated** Supabase project for Preview. Do not reuse Production secrets.
2. Set Preview `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and server-only `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY`.
3. Set Preview `APP_ORIGIN` to the intended Preview origin after deciding the canonical host.
4. Add Preview Auth redirect URLs for that origin.
5. Redeploy Preview after the env change.
6. Provide authorized test accounts for student, counsellor, Front Desk, Accounts, Admission, HR, and admin. Do not disable Deployment Protection to make testing easier.
