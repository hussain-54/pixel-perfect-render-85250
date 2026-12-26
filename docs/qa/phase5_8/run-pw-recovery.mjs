import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const outDir = path.join(repoRoot, "docs", "qa", "phase5_8");
const stdoutPath = path.join(outDir, "playwright-recovery-stdout.txt");
const exitPath = path.join(outDir, "playwright-recovery-exit.txt");
fs.writeFileSync(exitPath, `PLAYWRIGHT_RECOVERY_NODE_START=${new Date().toISOString()}\n`);
const log = fs.createWriteStream(stdoutPath, { flags: "w" });
const child = spawn(
  process.execPath,
  [
    path.join(repoRoot, "node_modules", "@playwright", "test", "cli.js"),
    "test",
    "--project=chromium",
    "--reporter=line",
    "e2e/auth/password-recovery.spec.ts",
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
    `PLAYWRIGHT_RECOVERY_EXIT:${code ?? "null"}\nPLAYWRIGHT_RECOVERY_END=${new Date().toISOString()}\n`,
  );
});
