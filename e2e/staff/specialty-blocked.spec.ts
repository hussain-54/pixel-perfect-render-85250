import { test, expect } from "@playwright/test";
import {
  fdCredentials,
  accountsCredentials,
  admissionCredentials,
  hrCredentials,
  marketingCredentials,
  operationsCredentials,
  managerCredentials,
  hasFdCredentials,
  hasAccountsCredentials,
  hasAdmissionCredentials,
  hasHrCredentials,
  hasMarketingCredentials,
  hasOperationsCredentials,
  hasManagerCredentials,
  hasLifecycleCredentials,
} from "../fixtures/credentials";
import { signInViaUi } from "../fixtures/auth";
import { gotoReady } from "../fixtures/ready";
import { STAFF_SPECIALTY_UNAUTH_ROUTES } from "../fixtures/routes";

test.describe("Specialty desks — unauthenticated", () => {
  for (const path of STAFF_SPECIALTY_UNAUTH_ROUTES) {
    test(`${path} redirects to sign-in`, async ({ page }) => {
      await gotoReady(page, path);
      await expect(page).toHaveURL(/\/sign-in/);
    });
  }
});

test.describe("Specialty desks (env-gated)", () => {
  test("Front Desk smoke", async ({ page }) => {
    test.skip(
      !hasFdCredentials(),
      "BLOCKED: set E2E_FD_EMAIL and E2E_FD_PASSWORD for Front Desk E2E",
    );
    const creds = fdCredentials()!;
    await signInViaUi(page, creds, "/staff/front-desk");
    await expect(page.locator("body")).toBeVisible();
    await gotoReady(page, "/staff/register");
    // Dry-run only: page must load; do not submit create
    await expect(page).toHaveURL(/\/staff\/register/);
  });

  test("Accounts / finance smoke", async ({ page }) => {
    test.skip(
      !hasAccountsCredentials(),
      "BLOCKED: set E2E_ACC_EMAIL and E2E_ACC_PASSWORD for Accounts E2E",
    );
    const creds = accountsCredentials()!;
    await signInViaUi(page, creds, "/staff/finance");
    await expect(page.locator("body")).toBeVisible();
    await gotoReady(page, "/staff/banking");
    await expect(page).toHaveURL(/\/staff\/(banking|finance)/);
  });

  test("Admission Team smoke", async ({ page }) => {
    test.skip(
      !hasAdmissionCredentials(),
      "BLOCKED: set E2E_AO_EMAIL and E2E_AO_PASSWORD for Admission Team E2E",
    );
    const creds = admissionCredentials()!;
    await signInViaUi(page, creds, "/staff/dashboard");
    await gotoReady(page, "/staff/applications");
    await expect(page).toHaveURL(/\/staff\//);
    await expect(page).not.toHaveURL(/\/admin\//);
    await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
  });

  test("HR desk smoke", async ({ page }) => {
    test.skip(!hasHrCredentials(), "BLOCKED: set E2E_HR_EMAIL and E2E_HR_PASSWORD for HR E2E");
    const creds = hrCredentials()!;
    await signInViaUi(page, creds, "/staff/hr");
    await expect(page).toHaveURL(/\/staff\/hr/);
    await expect(page).not.toHaveURL(/\/admin\//);
    await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
  });

  test("Digital Marketing desk smoke", async ({ page }) => {
    test.skip(
      !hasMarketingCredentials(),
      "BLOCKED: set E2E_MKT_EMAIL and E2E_MKT_PASSWORD for Digital Marketing E2E",
    );
    const creds = marketingCredentials()!;
    await signInViaUi(page, creds, "/staff/marketing");
    await expect(page).toHaveURL(/\/staff\/marketing/);
    await expect(page).not.toHaveURL(/\/admin\//);
    await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
  });

  test("Office Ops desk smoke", async ({ page }) => {
    test.skip(
      !hasOperationsCredentials(),
      "BLOCKED: set E2E_OPS_EMAIL and E2E_OPS_PASSWORD for Office Ops E2E",
    );
    const creds = operationsCredentials()!;
    await signInViaUi(page, creds, "/staff/operations");
    await expect(page).toHaveURL(/\/staff\/operations/);
    await expect(page).not.toHaveURL(/\/admin\//);
    await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
  });

  test("Manager desk smoke", async ({ page }) => {
    test.skip(
      !hasManagerCredentials(),
      "BLOCKED: set E2E_MGR_EMAIL and E2E_MGR_PASSWORD for Manager E2E",
    );
    const creds = managerCredentials()!;
    await signInViaUi(page, creds, "/staff/dashboard");
    await gotoReady(page, "/staff/hr");
    await expect(page).toHaveURL(/\/staff\//);
    await expect(page).not.toHaveURL(/\/admin\//);
    await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
  });

  test("Student lifecycle FD→fee→student portal", async () => {
    test.skip(
      !hasLifecycleCredentials(),
      "BLOCKED: needs disposable staging + E2E_FD_* + E2E_ACC_* + E2E_ALLOW_MUTATIONS=1 — see docs/qa/STAGING_TEST_SETUP.md",
    );
  });
});
