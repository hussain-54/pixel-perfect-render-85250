import { test, expect } from "@playwright/test";
import { signInDemo } from "../fixtures/auth";
import { attachConsoleCapture } from "../fixtures/console";
import { gotoReady } from "../fixtures/ready";
import { STUDENT_ROUTES } from "../fixtures/routes";

test.describe("Student portal (demo)", () => {
  test.beforeEach(async ({ page }) => {
    await signInDemo(page, "student");
  });

  for (const route of STUDENT_ROUTES) {
    test(`renders ${route}`, async ({ page }) => {
      const capture = attachConsoleCapture(page);
      await gotoReady(page, route);
      await expect(page).toHaveURL(new RegExp(route.replace(/\//g, "\\/")));
      await expect(page.locator("body")).toBeVisible();
      await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
      capture.flush(test.info());
    });
  }

  test("sidebar navigates between student modules", async ({ page }) => {
    await gotoReady(page, "/student/dashboard");
    const profile = page.getByRole("link", { name: /profile/i }).first();
    await expect(profile).toBeVisible();
    await profile.click();
    await expect(page).toHaveURL(/\/student\/profile/);
  });

  test("notifications list has no nested buttons", async ({ page }) => {
    await gotoReady(page, "/student/notifications");
    await expect(page.locator("button button")).toHaveCount(0);
    await expect(page.locator('[role="button"] button')).toHaveCount(0);
  });

  test("cannot open staff student detail with suite fake id", async ({ page }) => {
    await gotoReady(page, "/staff/students/s1");
    await expect(page).not.toHaveURL(/\/staff\/students/);
    await expect(page).toHaveURL(/\/student\//);
  });
});
