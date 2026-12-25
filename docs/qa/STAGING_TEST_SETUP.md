# GlobalRoots — Staging test setup (Phase 3)

**Purpose:** Unblock Front Desk, Accounts, specialty desks, student lifecycle, and password-email E2E without touching production data.

**Never:** commit secrets, put the service-role key in `VITE_*`, run lifecycle mutations against production, or use real student accounts for destructive tests.

## Dual role model (do not invent roles)

| Layer | Field | Values that matter for E2E |
| --- | --- | --- |
| Portal | `profiles.role` | `student`, `consultant`, `admin`, `super_admin` |
| Desk | `profiles.business_role` | `front_desk_student_affairs`, `counsellor_consultant`, `admission_team`, `accounts_banking_finance`, `hr_system`, `digital_manager`, `office_ops`, `manager`, `admin` |

Staff specialty desks use `app_role = consultant` plus an explicit `business_role`. See [`docs/testing/STAGING-TEST-ACCOUNTS.md`](../testing/STAGING-TEST-ACCOUNTS.md).

Demo counsellor is **not** a substitute for Front Desk, Accounts, Admission, HR, Digital, Ops, or Manager.

## Local Playwright env (gitignored)

Copy [`.env.e2e.example`](../../.env.e2e.example) to `.env.e2e`. `.env.e2e` stays gitignored. Never commit real passwords.

Phase 3 confirmed `.env.e2e` is still **absent**.

| Variable | Unlocks |
| --- | --- |
| `E2E_FD_EMAIL` / `E2E_FD_PASSWORD` | Front Desk authenticated dry-run |
| `E2E_ACC_EMAIL` / `E2E_ACC_PASSWORD` | Accounts finance/banking read-only smoke |
| `E2E_AO_EMAIL` / `E2E_AO_PASSWORD` | Admission Team smoke |
| `E2E_HR_EMAIL` / `E2E_HR_PASSWORD` | HR desk smoke |
| `E2E_MKT_EMAIL` / `E2E_MKT_PASSWORD` | Digital Marketing desk smoke |
| `E2E_OPS_EMAIL` / `E2E_OPS_PASSWORD` | Office Ops desk smoke |
| `E2E_MGR_EMAIL` / `E2E_MGR_PASSWORD` | Manager desk smoke |
| `E2E_ALLOW_MUTATIONS=1` | Opt-in mutations **only** on disposable staging |

Demo DEV accounts (`vite` only) cover student / counsellor / admin. They are **not** Front Desk or Accounts.

Without those variables, the Chromium suite keeps **12** tests skipped with explicit `BLOCKED:` reasons.

## Supabase / Auth prerequisites

From [`.env.example`](../../.env.example) and [`docs/testing/AUTH-PASSWORD-REDIRECTS.md`](../testing/AUTH-PASSWORD-REDIRECTS.md):

1. `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the **staging** project.
2. Server-only `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`) for Admin invite/account tools.
3. `APP_ORIGIN` matching the host under test (local: `http://127.0.0.1:3000`).
4. Supabase Dashboard → Authentication → URL Configuration:
   - Site URL for staging/local as appropriate
   - Redirect allow-list must include `{origin}/reset-password` (local E2E: `http://127.0.0.1:3000/reset-password`)
5. A **dedicated test inbox** for recovery emails. Do not send recovery mail to customers.

## Provisioning path

1. Confirm the staging project (not production).
2. Designate primary admin per staging docs.
3. Invite Front Desk, Accounts, Admission, HR, Digital, Ops, and Manager staff with the correct `business_role`.
4. Put emails/passwords only in `.env.e2e`.
5. Lifecycle mutations require disposable student identity + fee RPC on that staging project. Do not invent tables or RPCs.
6. Keep `E2E_ALLOW_MUTATIONS` unset unless the target is disposable staging.

## Playwright execution (Mode A preferred)

```powershell
cd "C:\Users\Black Scorpion\Downloads\pixel-perfect-render-85250-main"
npm run dev:e2e
# second terminal:
$env:PLAYWRIGHT_BROWSERS_PATH = "$env:LOCALAPPDATA\ms-playwright"
npm run test:e2e:chromium
```

Health check: `http://127.0.0.1:3000/sign-in` should return HTTP 200.

Mode B: with port 3000 free, `npm run test:e2e:chromium` may start Vite through Playwright `webServer`. This is supported as fallback and is fragile with the Nitro Vite plugin in some environments (`NitroViteError`). Do not start a second Vite on port 3000 while Mode A is already running. Nitro/Vite plugins were left unchanged.

The Phase 3 acceptance Chromium run used Mode B because the earlier Mode A process was no longer listening. Result: **144 passed / 0 failed / 12 skipped**.

Firefox / WebKit projects are configured, but those browsers were **not installed** in this environment. Status: **NOT TESTED**.

If agent sandboxes override `PLAYWRIGHT_BROWSERS_PATH`, point it at the user cache that actually contains Chromium / headless shell:

`%LOCALAPPDATA%\ms-playwright`

If a Playwright run hangs before the first test, check for locked `test-results/` or `playwright-report/` folders. Vite is configured to ignore those directories in `server.watch`.
