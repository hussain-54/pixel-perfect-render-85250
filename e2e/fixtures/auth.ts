import { expect, type Page, type Browser } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { DEMO, type DemoRole } from "./credentials";
import { gotoReady } from "./ready";

const AUTH_DIR = path.resolve(process.cwd(), "playwright/.auth");

export function authStatePath(role: string) {
  return path.join(AUTH_DIR, `${role}.json`);
}

export async function signInViaUi(
  page: Page,
  creds: { email: string; password: string },
  expectedPathPrefix: string,
) {
  const urlPattern = new RegExp(expectedPathPrefix.replace(/\//g, "\\/"));
  const email = page.locator("#sign-in-email");
  const password = page.locator("#sign-in-password");
  const submit = page.getByRole("button", { name: /^sign in$/i });

  async function fillAndSubmit() {
    await gotoReady(page, "/sign-in");
    await email.fill(creds.email);
    await password.fill(creds.password);
    // Hydration remount can wipe controlled inputs; values must survive before submit.
    await expect(email).toHaveValue(creds.email);
    await expect(password).toHaveValue(creds.password);
    await submit.click();
  }

  await fillAndSubmit();
  try {
    await expect(page).toHaveURL(urlPattern, { timeout: 20_000 });
    return;
  } catch (firstError) {
    const stillOnSignIn = /\/sign-in/.test(page.url());
    const alert = page.getByRole("alert");
    const alertVisible = await alert.isVisible().catch(() => false);
    const alertText = alertVisible ? ((await alert.innerText().catch(() => "")) ?? "") : "";
    const transientSignInFailure = /unable to sign in right now/i.test(alertText);
    if (!stillOnSignIn || (alertVisible && !transientSignInFailure)) throw firstError;
    await fillAndSubmit();
    await expect(page).toHaveURL(urlPattern, { timeout: 30_000 });
  }
}

export async function signInDemo(page: Page, role: DemoRole) {
  const account = DEMO[role];
  await signInViaUi(page, account, account.home);
}

export async function ensureAuthState(browser: Browser, role: DemoRole) {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  const file = authStatePath(role);
  if (fs.existsSync(file)) return file;

  const context = await browser.newContext();
  const page = await context.newPage();
  await signInDemo(page, role);
  await context.storageState({ path: file });
  await context.close();
  return file;
}

export async function signOutFromPortal(page: Page) {
  await expect(page.locator("vite-error-overlay")).toHaveCount(0);
  const signOut = page.getByRole("button", { name: /sign out/i }).first();
  if (await signOut.isVisible().catch(() => false)) {
    await expect(signOut).toBeEnabled();
    await signOut.click();
  } else {
    // Mobile / overflow menus may nest Sign out as a menuitem
    const menu = page.getByRole("button", { name: /menu|account|open/i }).first();
    if (await menu.isVisible().catch(() => false)) await menu.click();
    await page
      .getByRole("button", { name: /sign out/i })
      .first()
      .click();
  }
  await expect(page).toHaveURL(/\/sign-in|\/$/, { timeout: 20_000 });
}
