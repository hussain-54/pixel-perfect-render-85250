# GlobalRoots — Vercel readiness report

**Date:** 2026-12-22  
**Investigation:** Production build root-cause and safe release preparation  
**Scope:** Repository, local runtime, and local `npm run build` only.  
**Not done:** Vercel account login, project linking, env inspection on Vercel, Preview/Production deploy, commit, or push.

This audit does **not** prove a live Vercel deployment. A finished local Nitro output would be evidence of a successful production build, not of hosted runtime behaviour.

## Verdict

| Scope | Status |
| --- | --- |
| Local production build (`vite build`) | **FAIL / incomplete** — repeated `npm run build` runs stop before Nitro writes a server entry. `.output/server/index.mjs` is absent. Client files on disk are partial and are **not** a pass. |
| `vercel.json` framework hint | **PASS** — `"framework": "tanstack-start"` |
| Env contract in repo docs | **PASS** as documentation; live Vercel values **NOT TESTED** |
| Demo auth hard-off in production builds | **PASS** (source + unit tests) |
| Vercel project / Preview / Production deploy | **NOT TESTED** — no account access |
| Owner go-live on Vercel | **NO-GO** |

**Release recommendation: NO-GO.**

No application, Vite, Nitro, or dependency change was made. The incomplete build was reproduced, but no compiler error, config error, or source defect was proven, so a speculative fix was not applied.

## Exact root cause

The production build does **not** fail with a reported TanStack Start, Vite, or Nitro compile error. The Vite build process stops while it is still writing output, and the operating system records no Node crash for those stops.

Two stop points were captured:

1. **Repeated `npm run build` / `npx vite build` reruns on 2026-12-22.**  
   Terminal output ends after the npm/Vite header. The command returns in about 41–52 seconds. The follow-up `BUILD_EXIT` line is never printed. No `vite` / `npm run build` process remains. `.output/server/index.mjs` is missing. `.output/server` is often missing entirely. `.output/public` is left partial: most files keep an earlier timestamp, and four JPEGs are rewritten at the cutoff second (`consult-Pa3JauXz.jpg`, `dest-canada-CO5czpua.jpg`, `dest-finland-BYd_AAWn.jpg`, `dest-france-CQnTI-2r.jpg`). That is an interrupted client emit, not a finished client build.

2. **Furthest captured production log, detached `vite build --debug` started 2026-12-22 00:09.**  
   This is the only run in this investigation that got past the client bundle:

```text
[nitro] build:before: 0.212ms
[nitro] rollup:before: 0.018ms
vite v8.3.8 building client environment for production...
✓ 3961 modules transformed.
✓ built in 25.78s
vite v8.3.8 building ssr environment for production...
✓ 476 modules transformed.
```

   After `476 modules transformed`, the log ends. There is no `rendering chunks` line, no Nitro server-success line, and no error. `.output/public` then contained 190 files. `.output/server` existed and contained **0** files. `index.mjs` was absent. `nitro.json` was absent. The Node process was later gone. Stderr contained Vite debug/plugin timing and a chunk-size warning only.

**Cause classification**

| Candidate | Result |
| --- | --- |
| TanStack Start / Vite / Nitro compile error | **Not observed.** No `error during build`, no stack, no failed plugin message. |
| Missing Nitro config or wrong server entry | **Not supported.** `vite.config.ts` uses `tanstackStart({ server: { entry: "server" } })` and `nitro()`. `src/server.ts` exists. No `nitro.config.*` is required for this setup. |
| Node / npm engine mismatch | **Not supported.** Node `v22.15.0`, npm `10.9.2`. TanStack Start requires Node `>=22.12.0`. Vite and Nitro accept `>=22.12.0`. |
| Installed version drift | **Not supported.** Installed pins match the lockfile: Vite `8.3.8`, Nitro `3.0.260603-beta`, `@tanstack/react-start` `1.168.60`, `@tanstack/react-router` `1.170.41`. Nitro peer range includes Vite 8. |
| Proven out-of-memory crash | **Not proven.** Free physical memory was about 2.3–4.1 GB during runs. No Resource-Exhaustion event and no Node dump were found. |
| Proven Windows Application Error | **Not found** for `node.exe` around the failed builds. |
| Agent/`npm run build` success from client files alone | **Rejected.** Partial `.output/public` is not a production build. |

The verified root cause of the incomplete production build is therefore:

**The Vite/Nitro production build process terminates before server generation.** When the process lives long enough, the client bundle finishes and SSR transforms 476 modules, then the process stops before Rolldown/Nitro writes `.output/server/index.mjs`. The repeated `npm run build` reruns in this verification stop even earlier, during client asset emission. In both cases the process disappears without a compiler diagnostic, so the incomplete `.output` tree is an interrupted build, not a successful Nitro output.

The terminating mechanism itself — native bundler abort versus external process kill — is **not proven**. A code or dependency change would be speculative, so none was made.

`package.json` overrides `rolldown` to `1.2.1`, while installed Vite `8.3.8` declares `rolldown ~1.2.18`. That mismatch is recorded as an unverified risk only. It was not changed.

## Files changed

None in the application, Vite config, Nitro setup, lockfile, database, or Vercel config.

Temporary local diagnostic files were used to capture logs and were not part of the release artifact.

## Fix implemented

None. No verified application or configuration defect was available to fix without guessing.

## Validation

Runtime:

| Item | Result |
| --- | --- |
| Node | `v22.15.0` (`D:\node.exe`) |
| npm | `10.9.2` |
| Build script | `"build": "vite build"` |

Gates run on 2026-12-22:

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** — exit 0, about 125s |
| `npm test` | **PASS** — 121 files, **655** tests, exit 0, about 92s |
| `npm run lint` | **PASS** — exit 0, about 54s |
| `npm run build` | **FAIL / incomplete** — see artifact check below |

Final `npm run build` started `2026-12-22 00:38:05`. Captured terminal output:

```text
> build
> vite build
```

The command returned in about 41 seconds. `FINAL_BUILD_EXIT` was not printed. Immediate artifact check:

| Artifact | Result |
| --- | --- |
| `.output/public` | Present, **140** files. Not a finished client emit. Four JPEGs rewritten at `00:38:44`; other files still dated `00:09:44`. |
| `.output/server` | **Absent** |
| `.output/server/index.mjs` | **Absent** |
| `.output/nitro.json` | **Absent** |
| Leftover `vite build` process | None |

Earlier same-night furthest run, after client success and SSR transform:

| Artifact | Result |
| --- | --- |
| `.output/public` | 190 files after `✓ built in 25.78s` |
| `.output/server` | Directory present, **0** files |
| `.output/server/index.mjs` | **Absent** |

A leftover October tree under `.tmp-output-bak/server` contains some `_libs` chunks and still has **no** `index.mjs`. That tree is not current build evidence.

`npx tsc --noEmit`, Vitest, and ESLint passing does not make the production build green.

## Build and runtime shape

| Item | Evidence |
| --- | --- |
| Build script | `package.json` → `"build": "vite build"` |
| Bundler | Vite `8.3.8` |
| App framework | `@tanstack/react-start` `1.168.60` |
| Server adapter | `nitro` `3.0.260603-beta` via `nitro/vite` in `vite.config.ts` |
| Server entry | TanStack Start `server: { entry: "server" }` → `src/server.ts` |
| Nitro config file | None |
| Host config | `vercel.json` sets only `$schema` + `"framework": "tanstack-start"` |
| Expected local artifact | `.output/public` **and** a populated `.output/server` with `index.mjs` |

`src/server.ts` wraps the TanStack Start fetch handler, starts the in-process task automation scheduler, and normalizes swallowed h3 500s into the branded error page. That runtime entry was not reached, because the server bundle was not generated.

## Environment contract

From [`.env.example`](../../.env.example) and server helpers:

| Variable | Exposure | Role |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Public (`import.meta.env`) | Browser + server Supabase URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public | Anon/publishable client key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Admin Auth / account tools |
| `SUPABASE_SECRET_KEY` | Server-only alias | Accepted if the preferred name is unset |
| `SUPABASE_URL` | Server-only fallback | Used if `VITE_SUPABASE_URL` is absent on the server |
| `APP_ORIGIN` | Server-only preferred | Auth recovery / password-reset absolute URLs |
| `SITE_URL` / `VITE_APP_ORIGIN` | Fallbacks | Used by `resolveAppOrigin()` when `APP_ORIGIN` is unset |

Rules that must stay true on Vercel:

- Never put the service-role / secret key in a `VITE_*` variable.
- `src/server/supabase-admin.ts` reads `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY` from `process.env` only.
- After adding server secrets, **Redeploy** is required.

Demo auth:

- `resolveDemoAuthEnabled` returns false whenever `PROD` is true, even if `VITE_ENABLE_DEMO_AUTH=true`.
- Production builds must not ship demo student / counsellor / admin sessions.

## Remaining deployment risks

1. **No local Nitro server entry.** Vercel/TanStack Start production hosting needs the server build. This verification never produced `.output/server/index.mjs`.
2. **Local Windows production build is not currently reproducible to completion** in this workspace. Historical notes already recorded intermittent local `vite build` hangs. A clean machine or the Vercel builder was not used in this pass.
3. **Nitro 3 beta + TanStack Start.** The adapter remains a beta pin. Hosted function size, cold start, and SSR were not observed on Vercel.
4. **Rolldown override.** Repo pins `rolldown` `1.2.1` while Vite `8.3.8` asks for `~1.2.18`. This was not proven to be the stop cause and was left unchanged.
5. **In-process scheduler** in `src/server.ts` may not run the same way on serverless/Vercel as on a long-lived Node process. Hosted scheduler behaviour: **NOT TESTED**.
6. **Auth redirects** depend on `APP_ORIGIN` plus the Supabase Site URL / redirect allow-list. Those dashboard settings were not inspected.
7. **Local build ≠ Vercel deploy.** This report did not create a Preview or Production deployment.

## Owner-only checklist (no account access in this pass)

Complete on the Vercel project before treating Production as signed off:

1. Framework detected as TanStack Start (matches `vercel.json`).
2. Production env:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`) — **not** `VITE_*`
   - `APP_ORIGIN=https://globalroots.pk` (or the canonical production origin)
3. Confirm no service-role value exists under any `VITE_*` name.
4. Redeploy after env changes.
5. Supabase Auth URL configuration:
   - Site URL `https://globalroots.pk`
   - Redirect allow-list includes `https://globalroots.pk/reset-password` (and `/change-password` if used)
6. Smoke Production: `/`, `/sign-in`, password recovery UI, one authenticated staff/admin path with a real (non-demo) account.
7. Confirm demo role switcher is absent on the production hostname.
8. Re-run `npm run build` on a machine where the process is allowed to finish, and confirm `.output/server/index.mjs` exists before any production sign-off.

## GO / NO-GO

**NO-GO** for Vercel production release.

TypeScript, Vitest, and lint are green. The production build is not. Client assets alone are not sufficient. Do not deploy from this verification.
