import { chromium } from "playwright";

const started = Date.now();
try {
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_USE_SYSTEM_CHROME === "1" ? "chrome" : undefined,
    headless: true,
    timeout: 20000,
  });
  const page = await browser.newPage();
  const response = await page.goto("http://127.0.0.1:3000/sign-in", { timeout: 20000 });
  console.log("LAUNCH_OK", {
    ms: Date.now() - started,
    status: response?.status() ?? null,
    url: page.url(),
  });
  await browser.close();
} catch (error) {
  console.error("LAUNCH_FAIL", error);
  process.exit(1);
}
