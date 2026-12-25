import { test, expect } from "@playwright/test";
import { attachConsoleCapture } from "../fixtures/console";
import { gotoReady } from "../fixtures/ready";
import { PUBLIC_ROUTES, PRIMARY_NAV_LABELS } from "../fixtures/routes";

test.describe("Public website pages", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`loads ${route}`, async ({ page }) => {
      const capture = attachConsoleCapture(page);
      const response = await gotoReady(page, route);
      expect(response, `no response for ${route}`).toBeTruthy();
      expect(response!.status(), `${route} HTTP status`).toBeLessThan(400);
      await expect(page.locator("body")).toBeVisible();
      await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
      capture.flush(test.info());
    });
  }

  test("homepage shows primary navigation labels", async ({ page }) => {
    await gotoReady(page, "/");
    const header = page.locator("header").first();
    await expect(header).toBeVisible();
    for (const label of PRIMARY_NAV_LABELS) {
      await expect(page.getByRole("link", { name: label }).first()).toBeVisible();
    }
  });

  test("header Free Consultation navigates to consultation anchor", async ({ page }) => {
    await gotoReady(page, "/");
    const cta = page.getByRole("link", { name: /free consultation/i }).first();
    await expect(cta).toBeVisible();
    await cta.click();
    await expect(page).toHaveURL(/#free-consultation/);
    await expect(page.locator("#free-consultation")).toBeVisible();
  });

  test("WhatsApp help link uses wa.me when present", async ({ page }) => {
    await gotoReady(page, "/");
    const wa = page.locator('a[href*="wa.me"]').first();
    if ((await wa.count()) === 0) {
      test.info().annotations.push({
        type: "note",
        description: "No WhatsApp wa.me link rendered on homepage in this run",
      });
      return;
    }
    const href = await wa.getAttribute("href");
    expect(href).toMatch(/wa\.me\/\d+/);
  });

  test("consultation form shows validation on empty submit", async ({ page }) => {
    await gotoReady(page, "/");
    await page.locator("#free-consultation").scrollIntoViewIfNeeded();
    const section = page.locator("#free-consultation");
    await expect(section).toBeVisible();
    const submit = section
      .getByRole("button", { name: /enquire now|submit|send|book|request/i })
      .first();
    await expect(submit).toBeVisible();
    await submit.click();
    await expect(
      section.getByRole("alert").filter({ hasText: /privacy|terms|check the form/i }),
    ).toBeVisible({ timeout: 8_000 });
    await expect(page.getByText(/request received/i)).toHaveCount(0);
  });

  test("blog listing loads; detail only if a post link exists", async ({ page }) => {
    await gotoReady(page, "/blog");
    await expect(page.locator("body")).toBeVisible();
    const postLink = page.locator('a[href^="/blog/"]').filter({ hasNotText: /^$/ }).first();
    if ((await postLink.count()) === 0) {
      test.info().annotations.push({
        type: "note",
        description: "Blog empty or no slug links — detail navigation skipped",
      });
      return;
    }
    await postLink.click();
    await expect(page).toHaveURL(/\/blog\/.+/);
    await expect(page.locator("body")).toBeVisible();
  });

  test("footer is present on homepage", async ({ page }) => {
    await gotoReady(page, "/");
    await expect(page.locator("footer").first()).toBeVisible();
  });
});
