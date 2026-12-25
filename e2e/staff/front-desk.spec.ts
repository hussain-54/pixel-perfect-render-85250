import { test, expect } from "@playwright/test";
import { signInDemo, signInViaUi } from "../fixtures/auth";
import { fdCredentials, hasFdCredentials, allowE2eMutations } from "../fixtures/credentials";
import { gotoReady } from "../fixtures/ready";

const FD_PROTECTED = ["/staff/front-desk", "/staff/register", "/staff/intake"] as const;

test.describe("Front Desk — unauthenticated", () => {
  for (const path of FD_PROTECTED) {
    test(`${path} redirects to sign-in`, async ({ page }) => {
      await gotoReady(page, path);
      await expect(page).toHaveURL(/\/sign-in/);
    });
  }
});

test.describe("Front Desk — counsellor cannot use FD shell", () => {
  test.beforeEach(async ({ page }) => {
    await signInDemo(page, "consultant");
  });

  test("redirected from front-desk and register", async ({ page }) => {
    await gotoReady(page, "/staff/front-desk");
    await expect(page).toHaveURL(/\/staff\/(dashboard|students)/);
    await gotoReady(page, "/staff/register");
    await expect(page).toHaveURL(/\/staff\/(dashboard|students)/);
  });
});

test.describe("Front Desk — env-gated authenticated", () => {
  test("dashboard + register dry-run", async ({ page }) => {
    test.skip(
      !hasFdCredentials(),
      "BLOCKED: set E2E_FD_EMAIL and E2E_FD_PASSWORD for Front Desk E2E",
    );
    const creds = fdCredentials()!;
    await signInViaUi(page, creds, "/staff/front-desk");
    await expect(page.locator("body")).toBeVisible();
    await expect(page.getByText(/something went wrong/i)).toHaveCount(0);

    // Read-only: dashboard search / intake list / fee queue UI. No create, assign, or fee verify.
    await gotoReady(page, "/staff/front-desk");
    await expect(page).toHaveURL(/\/staff\/front-desk/);
    const search = page
      .getByRole("searchbox")
      .or(page.getByPlaceholder(/search/i))
      .first();
    if ((await search.count()) > 0) {
      await expect(search).toBeVisible();
    }

    await gotoReady(page, "/staff/intake");
    await expect(page).toHaveURL(/\/staff\/intake/);
    await expect(page.locator("body")).toBeVisible();

    await gotoReady(page, "/staff/finance");
    await expect(page).toHaveURL(/\/staff\//);
    await expect(page).not.toHaveURL(/\/admin\//);

    await gotoReady(page, "/staff/register");
    await expect(page).toHaveURL(/\/staff\/register/);
    // Dry-run: empty submit validation only — never create a student by default
    const submit = page.getByRole("button", { name: /register|submit|save|create/i }).first();
    if ((await submit.count()) > 0) {
      await submit.click();
      const invalid = page.locator(
        ":invalid, [aria-invalid='true'], [role='alert'], .text-destructive",
      );
      await expect(invalid.first()).toBeVisible({ timeout: 8_000 });
    }

    test.info().annotations.push({
      type: "note",
      description: allowE2eMutations()
        ? "E2E_ALLOW_MUTATIONS=1 set — create still not automated unless a later dedicated lifecycle spec runs on disposable staging"
        : "Mutations disabled (default). Set E2E_ALLOW_MUTATIONS=1 only on disposable staging.",
    });
  });
});
