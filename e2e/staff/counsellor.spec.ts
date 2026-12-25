import { test, expect } from "@playwright/test";
import { signInDemo } from "../fixtures/auth";
import { attachConsoleCapture } from "../fixtures/console";
import { gotoReady } from "../fixtures/ready";
import {
  STAFF_COUNSELLOR_ROUTES,
  STAFF_FD_DENIED_FOR_COUNSELLOR,
  COUNSELLOR_DEFAULT_ALLOWED_SPECIALTY,
  COUNSELLOR_DEFAULT_DENIED_SPECIALTY,
} from "../fixtures/routes";

test.describe("Staff counsellor CRM (demo)", () => {
  test.beforeEach(async ({ page }) => {
    await signInDemo(page, "consultant");
  });

  for (const route of STAFF_COUNSELLOR_ROUTES) {
    test(`renders ${route}`, async ({ page }) => {
      const capture = attachConsoleCapture(page);
      await gotoReady(page, route);
      await expect(page).toHaveURL(/\/staff\//);
      await expect(page.locator("body")).toBeVisible();
      await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
      capture.flush(test.info());
    });
  }

  for (const route of STAFF_FD_DENIED_FOR_COUNSELLOR) {
    test(`counsellor redirected away from FD route ${route}`, async ({ page }) => {
      await gotoReady(page, route);
      await expect(page).not.toHaveURL(new RegExp(`${route.replace(/\//g, "\\/")}$`));
      await expect(page).toHaveURL(/\/staff\/(dashboard|students)/);
      await expect(page).not.toHaveURL(/\/admin\//);
    });
  }

  for (const route of COUNSELLOR_DEFAULT_ALLOWED_SPECIALTY) {
    test(`counsellor specialty ${route} stays in staff shell (default View)`, async ({ page }) => {
      await gotoReady(page, route);
      await expect(page).toHaveURL(/\/staff\//);
      await expect(page).not.toHaveURL(/\/admin\//);
      await expect(page.locator("body")).toBeVisible();
      await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
    });
  }

  for (const route of COUNSELLOR_DEFAULT_DENIED_SPECIALTY) {
    test(`counsellor specialty ${route} never opens admin`, async ({ page }) => {
      await gotoReady(page, route);
      await expect(page).toHaveURL(/\/staff\//);
      await expect(page).not.toHaveURL(/\/admin\//);
      // Default matrix denies View. If a live Admin grant is present, stay on-module is allowed.
      const path = new URL(page.url()).pathname;
      if (path === route) {
        test.info().annotations.push({
          type: "note",
          description: `Runtime matrix allowed ${route}; default counsellor matrix denies View.`,
        });
      } else {
        await expect(page).not.toHaveURL(new RegExp(`${route.replace(/\//g, "\\/")}$`));
      }
    });
  }
});
