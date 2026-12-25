import { defineConfig, devices } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/** Load `.env` / `.env.e2e` into process.env without adding a dotenv dependency. */
function loadEnvFile(fileName: string) {
  const full = path.resolve(process.cwd(), fileName);
  if (!fs.existsSync(full)) return;
  const text = fs.readFileSync(full, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(".env");
loadEnvFile(".env.e2e");

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Single worker: Vite DEV + TanStack Start hydration is flaky under parallel load.
  workers: 1,
  reporter: [
    ["list"],
    [
      "html",
      {
        open: "never",
        outputFolder: process.env.PLAYWRIGHT_HTML_OUTPUT_DIR ?? "playwright-report",
      },
    ],
    ...(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE
      ? ([["json", { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE }]] as const)
      : []),
  ],
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
        // Host AV may block Playwright's Chromium drop of chrome_elf.dll / D3DCompiler_47.dll.
        ...(process.env.PLAYWRIGHT_USE_SYSTEM_CHROME === "1" ? { channel: "chrome" as const } : {}),
      },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    // Mode B — Playwright-owned server (fragile with Nitro in some environments).
    // Prefer Mode A: `npm run dev:e2e` then `npm run test:e2e:chromium` (reuseExistingServer).
    command: "npx vite --host 127.0.0.1 --port 3000",
    url: `${baseURL}/sign-in`,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
