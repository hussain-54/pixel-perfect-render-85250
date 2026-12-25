import { test, expect } from "@playwright/test";
import { signInDemo } from "../fixtures/auth";
import { assertNoHorizontalOverflow } from "../fixtures/overflow";
import { gotoReady } from "../fixtures/ready";
import { VIEWPORTS } from "../fixtures/routes";

const SMOKE_PATHS = ["/", "/contact", "/sign-in"] as const;

test.describe("Responsive viewports", () => {
  for (const vp of VIEWPORTS) {
    test.describe(`${vp.name} (${vp.width}x${vp.height})`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      for (const path of SMOKE_PATHS) {
        test(`public ${path}`, async ({ page }) => {
          await gotoReady(page, path);
          await expect(page.locator("body")).toBeVisible();
          await assertNoHorizontalOverflow(page);
        });
      }

      test("student dashboard shell", async ({ page }) => {
        await signInDemo(page, "student");
        await assertNoHorizontalOverflow(page);
      });

      test("staff dashboard shell", async ({ page }) => {
        await signInDemo(page, "consultant");
        await assertNoHorizontalOverflow(page);
      });

      test("admin dashboard shell", async ({ page }) => {
        await signInDemo(page, "admin");
        await assertNoHorizontalOverflow(page);
      });
    });
  }

  test("mobile nav opens on 390px homepage", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoReady(page, "/");
    const menuBtn = page.getByRole("button", { name: /menu|open navigation|toggle/i }).first();
    if ((await menuBtn.count()) === 0) {
      const any = page.locator("header button").first();
      await expect(any).toBeVisible();
      await any.click();
    } else {
      await menuBtn.click();
    }
    await expect(
      page.getByRole("link", { name: /about us|services|contact/i }).first(),
    ).toBeVisible();
  });
});
