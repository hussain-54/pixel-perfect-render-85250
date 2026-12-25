import { test, expect } from "@playwright/test";
import { signInDemo, signInViaUi } from "../fixtures/auth";
import { accountsCredentials, hasAccountsCredentials } from "../fixtures/credentials";
import { gotoReady } from "../fixtures/ready";

test.describe("Accounts / finance — unauthenticated", () => {
  for (const path of ["/staff/finance", "/staff/banking"] as const) {
    test(`${path} redirects to sign-in`, async ({ page }) => {
      await gotoReady(page, path);
      await expect(page).toHaveURL(/\/sign-in/);
    });
  }
});

test.describe("Accounts / finance — counsellor guard", () => {
  test.beforeEach(async ({ page }) => {
    await signInDemo(page, "consultant");
  });

  test("finance/banking stay in staff shell and never open admin", async ({ page }) => {
    await gotoReady(page, "/staff/finance");
    await expect(page).toHaveURL(/\/staff\//);
    await expect(page).not.toHaveURL(/\/admin\//);

    await gotoReady(page, "/staff/banking");
    await expect(page).toHaveURL(/\/staff\//);
    await expect(page).not.toHaveURL(/\/admin\//);
  });
});

test.describe("Accounts / finance — env-gated authenticated", () => {
  test("finance and banking read-only smoke", async ({ page }) => {
    test.skip(
      !hasAccountsCredentials(),
      "BLOCKED: set E2E_ACC_EMAIL and E2E_ACC_PASSWORD for Accounts E2E",
    );
    const creds = accountsCredentials()!;
    await signInViaUi(page, creds, "/staff/finance");
    await expect(page.locator("body")).toBeVisible();
    await expect(page.getByText(/something went wrong/i)).toHaveCount(0);

    await gotoReady(page, "/staff/banking");
    await expect(page).toHaveURL(/\/staff\/(banking|finance)/);
    await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
  });
});
