import { chromium } from "playwright";

const started = Date.now();
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  timeout: 30000,
});
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const response = await page.goto("http://127.0.0.1:3000/sign-in", {
    waitUntil: "load",
    timeout: 30000,
  });
  const emailVisible = await page.locator("#sign-in-email").isVisible();
  console.log(
    "CONTEXT_OK",
    JSON.stringify({
      ms: Date.now() - started,
      status: response?.status() ?? null,
      url: page.url(),
      emailVisible,
    }),
  );
  await context.close();
} finally {
  await browser.close();
}
