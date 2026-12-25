import { test, expect } from "@playwright/test";
import { signInDemo } from "../fixtures/auth";
import { attachConsoleCapture } from "../fixtures/console";
import { gotoReady } from "../fixtures/ready";
import { ADMIN_SIDEBAR_ROUTES, ADMIN_DEEP_ROUTES } from "../fixtures/routes";

test.describe("Admin portal (demo)", () => {
  test.beforeEach(async ({ page }) => {
    await signInDemo(page, "admin");
  });

  for (const route of ADMIN_SIDEBAR_ROUTES) {
    test(`sidebar module ${route}`, async ({ page }) => {
      const capture = attachConsoleCapture(page);
      await gotoReady(page, route);
      await expect(page).toHaveURL(new RegExp(route.replace(/\//g, "\\/")));
      await expect(page.locator("body")).toBeVisible();
      await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
      capture.flush(test.info());
    });
  }

  for (const route of ADMIN_DEEP_ROUTES) {
    test(`deep link ${route}`, async ({ page }) => {
      const capture = attachConsoleCapture(page);
      await gotoReady(page, route);
      await expect(page).toHaveURL(/\/admin\//);
      await expect(page.locator("body")).toBeVisible();
      capture.flush(test.info());
    });
  }

  test("accounts redirect lands on users-roles", async ({ page }) => {
    await gotoReady(page, "/admin/accounts");
    await expect(page).toHaveURL(/\/admin\/users-roles/);
  });
});
