import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const outDir = path.join(repoRoot, "docs", "qa", "phase5_8");
const stdoutPath = path.join(outDir, "playwright-relevant-stdout.txt");
const exitPath = path.join(outDir, "playwright-relevant-exit.txt");
fs.writeFileSync(exitPath, `PLAYWRIGHT_RELEVANT_NODE_START=${new Date().toISOString()}\n`);
const log = fs.createWriteStream(stdoutPath, { flags: "w" });
const child = spawn(
  process.execPath,
  [
    path.join(repoRoot, "node_modules", "@playwright", "test", "cli.js"),
    "test",
    "--project=chromium",
    "--reporter=line",
    "e2e/public",
    "e2e/student",
    "e2e/staff/counsellor.spec.ts",
    "e2e/admin",
    "e2e/security",
    "e2e/auth/sign-in.spec.ts",
    "e2e/responsive",
    "e2e/staff/front-desk.spec.ts",
    "e2e/staff/specialty-blocked.spec.ts",
    "e2e/staff/accounts.spec.ts",
  ],
  {
    cwd: repoRoot,
    env: { ...process.env, PLAYWRIGHT_USE_SYSTEM_CHROME: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  },
);
child.stdout.pipe(log);
child.stderr.pipe(log);
child.on("exit", (code, signal) => {
  log.end();
  fs.appendFileSync(
    exitPath,
    `PLAYWRIGHT_RELEVANT_EXIT:${code ?? "null"}\nPLAYWRIGHT_RELEVANT_SIGNAL:${signal ?? ""}\nPLAYWRIGHT_RELEVANT_END=${new Date().toISOString()}\n`,
  );
});
