import type { Page, TestInfo } from "@playwright/test";

export type ConsoleCapture = {
  errors: string[];
  pageErrors: string[];
  failedRequests: string[];
};

const ALLOW_ERROR_SUBSTR = [
  "favicon",
  "Failed to load resource: net::ERR_FAILED",
  // Third-party map/embed noise
  "maps.google",
  "googletagmanager",
  "google-analytics",
  "doubleclick",
];

function isAllowed(message: string) {
  const lower = message.toLowerCase();
  return ALLOW_ERROR_SUBSTR.some((s) => lower.includes(s.toLowerCase()));
}

/** Attach listeners; call `flush` in afterEach / finally to annotate failures. */
export function attachConsoleCapture(
  page: Page,
): ConsoleCapture & { flush: (info: TestInfo) => void } {
  const errors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (!isAllowed(text)) errors.push(text);
  });

  page.on("pageerror", (err) => {
    const text = err.message;
    if (!isAllowed(text)) pageErrors.push(text);
  });

  page.on("requestfailed", (req) => {
    const url = req.url();
    const failure = req.failure()?.errorText ?? "failed";
    const line = `${req.method()} ${url} — ${failure}`;
    if (!isAllowed(line)) failedRequests.push(line);
  });

  return {
    errors,
    pageErrors,
    failedRequests,
    flush(info) {
      const genuine = [...errors, ...pageErrors];
      if (genuine.length || failedRequests.length) {
        void info.attach("console-network-capture", {
          body: JSON.stringify({ consoleErrors: errors, pageErrors, failedRequests }, null, 2),
          contentType: "application/json",
        });
      }
    },
  };
}
