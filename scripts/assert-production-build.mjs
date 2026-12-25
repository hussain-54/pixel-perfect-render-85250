#!/usr/bin/env node
/**
 * Fail the production build when Nitro did not emit a real server entry.
 * Never writes .output/server/index.mjs.
 * Never writes .vercel/output server files.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const localIndexPath = resolve(process.cwd(), ".output/server/index.mjs");
const vercelNitroPath = resolve(process.cwd(), ".vercel/output/nitro.json");
const vercelFunctionsDir = resolve(process.cwd(), ".vercel/output/functions");

function fail(reason) {
  console.error(`[assert-production-build] ${reason}`);
  process.exit(1);
}

function looksGenerated(text) {
  return /\b(import|export|from)\b/.test(text) || /nitro|tanstack|fetch\s*\(/i.test(text);
}

function assertGeneratedFile(
  filePath,
  missingReason,
  emptyReason,
  invalidReason,
  placeholderReason,
) {
  if (!existsSync(filePath)) {
    fail(missingReason);
  }
  const stat = statSync(filePath);
  if (!stat.isFile() || stat.size <= 0) {
    fail(emptyReason);
  }
  const text = readFileSync(filePath, "utf8");
  if (!text.trim()) {
    fail(emptyReason);
  }
  if (!looksGenerated(text)) {
    fail(invalidReason);
  }
  if (/placeholder server entry|TODO fake nitro/i.test(text)) {
    fail(placeholderReason);
  }
  return stat;
}

function findVercelServerEntry() {
  const preferred = [
    join(vercelFunctionsDir, "__server.func", "index.mjs"),
    join(vercelFunctionsDir, "index.func", "index.mjs"),
    join(vercelFunctionsDir, "__server.func", "index.js"),
  ];
  for (const candidate of preferred) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  if (!existsSync(vercelFunctionsDir)) {
    return null;
  }
  const stack = [vercelFunctionsDir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile() && /^index\.(mjs|js)$/.test(entry.name)) {
        return full;
      }
    }
  }
  return null;
}

const onVercel = Boolean(process.env.VERCEL);

if (onVercel) {
  if (!existsSync(vercelNitroPath)) {
    fail(".vercel/output/nitro.json is missing. vite build exit 0 is not a production build.");
  }
  const serverEntry = findVercelServerEntry();
  if (!serverEntry) {
    fail(".vercel/output server function is missing. vite build exit 0 is not a production build.");
  }
  const stat = assertGeneratedFile(
    serverEntry,
    ".vercel/output server function is missing. vite build exit 0 is not a production build.",
    ".vercel/output server function is empty.",
    ".vercel/output server function is not a generated server module.",
    ".vercel/output server function looks like a placeholder.",
  );
  console.log(`[assert-production-build] ok ${serverEntry} (${stat.size} bytes)`);
  process.exit(0);
}

const stat = assertGeneratedFile(
  localIndexPath,
  ".output/server/index.mjs is missing. vite build exit 0 is not a production build.",
  ".output/server/index.mjs is empty.",
  ".output/server/index.mjs is not a generated server module.",
  ".output/server/index.mjs looks like a placeholder.",
);

console.log(`[assert-production-build] ok ${localIndexPath} (${stat.size} bytes)`);
