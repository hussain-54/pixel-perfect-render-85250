import { test, expect } from "@playwright/test";
import { signInDemo } from "../fixtures/auth";
import { gotoReady } from "../fixtures/ready";

test.describe("Security — safe non-destructive checks", () => {
  test("unauthenticated cannot stay on protected portals", async ({ page }) => {
    for (const path of ["/student/dashboard", "/staff/dashboard", "/admin/dashboard"]) {
      await gotoReady(page, path);
      await expect(page).toHaveURL(/\/sign-in/);
    }
  });

  test("student cannot open admin portal", async ({ page }) => {
    await signInDemo(page, "student");
    await gotoReady(page, "/admin/dashboard");
    await expect(page).not.toHaveURL(/\/admin\/dashboard/);
    await expect(page).toHaveURL(/\/student\//);
  });

  test("student cannot open staff portal", async ({ page }) => {
    await signInDemo(page, "student");
    await gotoReady(page, "/staff/dashboard");
    await expect(page).not.toHaveURL(/\/staff\/dashboard/);
    await expect(page).toHaveURL(/\/student\//);
  });

  test("consultant cannot open admin portal", async ({ page }) => {
    await signInDemo(page, "consultant");
    await gotoReady(page, "/admin/dashboard");
    await expect(page).not.toHaveURL(/\/admin\/dashboard/);
    await expect(page).toHaveURL(/\/staff\//);
  });

  test("admin cannot open student portal as home", async ({ page }) => {
    await signInDemo(page, "admin");
    await gotoReady(page, "/student/dashboard");
    await expect(page).not.toHaveURL(/\/student\/dashboard/);
    await expect(page).toHaveURL(/\/admin\//);
  });

  test("no service-role key leaked in homepage HTML", async ({ page }) => {
    const response = await gotoReady(page, "/");
    const body = (await response?.text()) ?? "";
    expect(body.toLowerCase()).not.toMatch(/service_role/);
    expect(body).not.toMatch(/SUPABASE_SERVICE_ROLE/);
  });

  test("no service-role key leaked on sign-in HTML", async ({ page }) => {
    const response = await gotoReady(page, "/sign-in");
    const body = (await response?.text()) ?? "";
    expect(body.toLowerCase()).not.toMatch(/service_role/);
    expect(body).not.toMatch(/SUPABASE_SERVICE_ROLE/);
  });

  test("no service-role key leaked on additional public and auth HTML", async ({ page }) => {
    for (const path of ["/about", "/sign-up", "/forgot-password", "/privacy"] as const) {
      const response = await gotoReady(page, path);
      const body = (await response?.text()) ?? "";
      expect(body.toLowerCase()).not.toMatch(/service_role/);
      expect(body).not.toMatch(/SUPABASE_SERVICE_ROLE/);
    }
  });

  test("unauthenticated specialty and admin URLs redirect to sign-in", async ({ page }) => {
    for (const path of [
      "/staff/front-desk",
      "/staff/finance",
      "/staff/intake",
      "/staff/hr",
      "/staff/marketing",
      "/staff/operations",
      "/staff/banking",
      "/admin/users-roles",
    ] as const) {
      await gotoReady(page, path);
      await expect(page).toHaveURL(/\/sign-in/);
    }
  });

  test("student cannot open staff student detail URL", async ({ page }) => {
    await signInDemo(page, "student");
    await gotoReady(page, "/staff/students/s1");
    await expect(page).not.toHaveURL(/\/staff\/students/);
    await expect(page).toHaveURL(/\/student\//);
  });

  test("password reset end-to-end email", async () => {
    test.skip(
      true,
      "BLOCKED: password email lifecycle needs Supabase redirect allow-list + inbox access",
    );
  });
});
