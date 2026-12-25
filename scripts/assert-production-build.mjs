#!/usr/bin/env node
/**
 * Fail the production build when Nitro did not emit a real server entry.
 * Never writes .output/server/index.mjs.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

const indexPath = resolve(process.cwd(), ".output/server/index.mjs");

function fail(reason) {
  console.error(`[assert-production-build] ${reason}`);
  process.exit(1);
}

if (!existsSync(indexPath)) {
  fail(".output/server/index.mjs is missing. vite build exit 0 is not a production build.");
}

const stat = statSync(indexPath);
if (!stat.isFile() || stat.size <= 0) {
  fail(".output/server/index.mjs is empty.");
}

const text = readFileSync(indexPath, "utf8");
if (!text.trim()) {
  fail(".output/server/index.mjs is empty.");
}

const looksGenerated =
  /\b(import|export|from)\b/.test(text) || /nitro|tanstack|fetch\s*\(/i.test(text);
if (!looksGenerated) {
  fail(".output/server/index.mjs is not a generated server module.");
}
if (/placeholder server entry|TODO fake nitro/i.test(text)) {
  fail(".output/server/index.mjs looks like a placeholder.");
}

console.log(`[assert-production-build] ok ${indexPath} (${stat.size} bytes)`);
