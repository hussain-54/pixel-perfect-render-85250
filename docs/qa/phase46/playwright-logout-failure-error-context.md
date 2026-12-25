# Logout failure evidence (first counted Chromium run)

- Test: `e2e/auth/sign-in.spec.ts` › Sign-in validation and flows › logout returns to public/auth surface
- Error: `TimeoutError: locator.click: Timeout 15000ms exceeded`
- Locator: `getByRole('button', { name: /sign out/i }).first()`
- Intercept: `<vite-error-overlay></vite-error-overlay> intercepts pointer events`
- Overlay text: `read ECONNRESET` / `at TCP.onStreamRead (node:internal/stream_base_commons:216:20)`
- Vite Mode A log:
  - `3:13:58 AM [vite] Internal server error: read ECONNRESET`
  - `3:16:56 AM [vite] Internal server error: read ECONNRESET`

The student dashboard had rendered. Sign out was visible, enabled, and stable, but the overlay blocked the click. This is a Mode A Vite connection reset during the long suite, not a Phase 4.6 auth or finance/HR rule change.
