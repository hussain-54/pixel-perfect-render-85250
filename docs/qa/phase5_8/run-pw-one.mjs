import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const outDir = path.join(repoRoot, "docs", "qa", "phase5_8");
const stdoutPath = path.join(outDir, "playwright-one-stdout.txt");
const exitPath = path.join(outDir, "playwright-one-exit.txt");
fs.writeFileSync(exitPath, `PW_ONE_NODE_START=${new Date().toISOString()}\n`);
const log = fs.createWriteStream(stdoutPath, { flags: "w" });
const child = spawn(
  process.execPath,
  [
    path.join(repoRoot, "node_modules", "@playwright", "test", "cli.js"),
    "test",
    "--project=chromium",
    "e2e/auth/sign-in.spec.ts",
    "-g",
    "loads /sign-in",
    "--reporter=line",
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
    `PW_ONE_NODE_EXIT:${code ?? "null"}\nPW_ONE_NODE_SIGNAL:${signal ?? ""}\nPW_ONE_NODE_END=${new Date().toISOString()}\n`,
  );
});
