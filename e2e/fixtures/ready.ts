import { expect, type Page } from "@playwright/test";

export type ReadyOptions = {
  /** Prefer a locator that only becomes usable after React hydration. */
  interactive?: string;
};

/**
 * Navigate and wait until the page is interactive (web-first), not an arbitrary sleep.
 */
export async function gotoReady(page: Page, path: string, options: ReadyOptions = {}) {
  const response = await page.goto(path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => undefined);

  await page
    .waitForFunction(
      () => {
        const scripts = Array.from(document.scripts);
        return scripts.some(
          (s) =>
            s.src.includes("tanstack-start") ||
            s.src.includes("virtual:tanstack") ||
            s.src.includes("/@id/") ||
            s.src.includes("client"),
        );
      },
      { timeout: 30_000 },
    )
    .catch(() => undefined);

  const urlPath = new URL(page.url()).pathname;

  if (urlPath.startsWith("/sign-in") || path.startsWith("/sign-in")) {
    await expect(page.locator("#sign-in-email")).toBeEnabled({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: /^sign in$/i })).toBeEnabled({
      timeout: 15_000,
    });
    return response;
  }

  if (urlPath.startsWith("/forgot-password") || path.startsWith("/forgot-password")) {
    await expect(page.locator("#reset-email")).toBeEnabled({ timeout: 30_000 });
    return response;
  }

  if (urlPath.startsWith("/sign-up") || path.startsWith("/sign-up")) {
    await expect(page.locator("form, main").first()).toBeVisible({ timeout: 30_000 });
    return response;
  }

  if (urlPath.startsWith("/reset-password") || path.startsWith("/reset-password")) {
    await expect(page.locator("main, body").first()).toBeVisible({ timeout: 30_000 });
    return response;
  }

  // Portal shells only — do not treat public `/student-visa` as `/student`.
  if (
    urlPath === "/student" ||
    urlPath.startsWith("/student/") ||
    urlPath === "/staff" ||
    urlPath.startsWith("/staff/") ||
    urlPath === "/admin" ||
    urlPath.startsWith("/admin/")
  ) {
    await expect(page.getByRole("button", { name: /sign out/i }).first()).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.locator("vite-error-overlay")).toHaveCount(0);
    return response;
  }

  const interactive = options.interactive ?? "header, main, body";
  await expect(page.locator(interactive).first()).toBeVisible({ timeout: 30_000 });
  return response;
}
