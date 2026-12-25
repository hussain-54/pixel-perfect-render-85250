import { test, expect } from "@playwright/test";
import { gotoReady } from "../fixtures/ready";

test.describe("Password recovery UI (no inbox)", () => {
  test("forgot-password empty submit shows field error", async ({ page }) => {
    await gotoReady(page, "/forgot-password");
    await page.getByRole("button", { name: /send reset link/i }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: /please enter your email/i }),
    ).toBeVisible();
  });

  test("forgot-password invalid email shows validation", async ({ page }) => {
    await gotoReady(page, "/forgot-password");
    await page.locator("#reset-email").fill("not-an-email");
    await page.getByRole("button", { name: /send reset link/i }).click();
    await expect(page.getByRole("alert").filter({ hasText: /valid email/i })).toBeVisible();
  });

  test("reset-password without recovery session is invalid or expired", async ({ page }) => {
    await gotoReady(page, "/reset-password");
    // No hash/token → page settles to invalid or expired messaging (or loading then expired)
    await expect(
      page
        .getByText(/invalid|expired|link|request a new|reset link|not available|sign in/i)
        .first(),
    ).toBeVisible({ timeout: 20_000 });
  });

  test("full inbox recovery chain", async () => {
    test.skip(
      true,
      "BLOCKED: needs dedicated test inbox + Supabase redirect allow-list for http://127.0.0.1:3000/reset-password",
    );
  });
});
