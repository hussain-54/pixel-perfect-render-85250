import { test, expect } from "@playwright/test";
import { DEMO, type DemoRole } from "../fixtures/credentials";
import { signInDemo, signOutFromPortal } from "../fixtures/auth";
import { AUTH_ROUTES } from "../fixtures/routes";
import { gotoReady } from "../fixtures/ready";

test.describe("Auth routes load", () => {
  for (const route of AUTH_ROUTES) {
    test(`loads ${route}`, async ({ page }) => {
      const res = await gotoReady(page, route);
      expect(res?.status() ?? 0).toBeLessThan(400);
      await expect(page.locator("body")).toBeVisible();
    });
  }
});

test.describe("Sign-in validation and flows", () => {
  test("empty submit shows field errors", async ({ page }) => {
    await gotoReady(page, "/sign-in");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: /please enter your email/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("alert").filter({ hasText: /please enter your password/i }),
    ).toBeVisible();
  });

  test("invalid email shows validation", async ({ page }) => {
    await gotoReady(page, "/sign-in");
    await page.getByLabel(/email address/i).fill("not-an-email");
    await page.locator("#sign-in-password").fill("demo1234");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page.getByRole("alert").filter({ hasText: /valid email/i })).toBeVisible();
  });

  test("incorrect password shows error", async ({ page }) => {
    await gotoReady(page, "/sign-in");
    await page.getByLabel(/email address/i).fill(DEMO.student.email);
    await page.locator("#sign-in-password").fill("wrong-password-xxx");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 15_000 });
  });

  test("demo student login lands on student dashboard", async ({ page }) => {
    await signInDemo(page, "student");
    await expect(page).toHaveURL(/\/student\/dashboard/);
  });

  test("demo consultant login lands on staff dashboard", async ({ page }) => {
    await signInDemo(page, "consultant");
    await expect(page).toHaveURL(/\/staff\/dashboard/);
  });

  test("demo admin login lands on admin dashboard", async ({ page }) => {
    await signInDemo(page, "admin");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
  });

  test("session persists after refresh", async ({ page }) => {
    await signInDemo(page, "student");
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/student\//);
    await expect(page.getByRole("button", { name: /sign out/i }).first()).toBeVisible();
  });

  for (const role of ["student", "consultant", "admin"] as const satisfies DemoRole[]) {
    test(`${role} logout returns to public/auth surface`, async ({ page }) => {
      await signInDemo(page, role);
      await signOutFromPortal(page);
      await page.goto(DEMO[role].home);
      await expect(page).toHaveURL(/\/sign-in/);
    });
  }

  test("unauthenticated student portal redirects to sign-in", async ({ page }) => {
    await page.goto("/student/dashboard");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("unauthenticated staff portal redirects to sign-in", async ({ page }) => {
    await page.goto("/staff/dashboard");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("unauthenticated admin portal redirects to sign-in", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
