#!/usr/bin/env node
/**
 * Phase 4.7 diagnostic production-build harness.
 * Records a real child exit code, unique logs, memory, and Nitro artifacts.
 * Never writes .output/server/index.mjs.
 */
import { spawn } from "node:child_process";
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { freemem, totalmem } from "node:os";

const root = process.cwd();
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const runDir = resolve(root, "docs/qa/phase47", `build-${stamp}`);
mkdirSync(runDir, { recursive: true });

const stdoutPath = join(runDir, "stdout.log");
const stderrPath = join(runDir, "stderr.log");
const metaPath = join(runDir, "meta.json");
const lockPath = resolve(root, ".tmp-phase47-build.lock");

function snapshot(label) {
  const publicDir = resolve(root, ".output/public");
  const publicCount = existsSync(publicDir)
    ? readdirSync(publicDir, { recursive: true }).filter((name) => {
        try {
          return statSync(join(publicDir, name)).isFile();
        } catch {
          return false;
        }
      }).length
    : 0;
  return {
    label,
    at: new Date().toISOString(),
    freeMb: Math.round(freemem() / 1024 / 1024),
    totalMb: Math.round(totalmem() / 1024 / 1024),
    publicCount,
    serverDir: existsSync(resolve(root, ".output/server")),
    indexMjs: existsSync(resolve(root, ".output/server/index.mjs")),
    nitroJson: existsSync(resolve(root, ".output/nitro.json")),
  };
}

if (existsSync(lockPath)) {
  const msg = `[phase47-harness] refusing to start: lock exists at ${lockPath}`;
  console.error(msg);
  writeFileSync(
    metaPath,
    JSON.stringify({ ok: false, reason: msg, start: snapshot("locked") }, null, 2),
  );
  process.exit(2);
}

writeFileSync(lockPath, `${process.pid}\n${new Date().toISOString()}\n`);

const startedAt = new Date().toISOString();
const startSnap = snapshot("start");
console.log(`[phase47-harness] runDir=${runDir}`);
console.log(`[phase47-harness] start=${startedAt} freeMb=${startSnap.freeMb}`);

const stdout = createWriteStream(stdoutPath);
const stderr = createWriteStream(stderrPath);
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
const child = spawn(npmCmd, ["run", "build"], {
  cwd: root,
  env: process.env,
  stdio: ["ignore", "pipe", "pipe"],
  windowsHide: true,
  shell: process.platform === "win32",
});

const samples = [startSnap];
const timer = setInterval(() => {
  const snap = snapshot("sample");
  samples.push(snap);
  console.log(
    `[phase47-harness] hb freeMb=${snap.freeMb} public=${snap.publicCount} index=${snap.indexMjs}`,
  );
}, 5000);

child.stdout.on("data", (chunk) => {
  stdout.write(chunk);
  process.stdout.write(chunk);
});
child.stderr.on("data", (chunk) => {
  stderr.write(chunk);
  process.stderr.write(chunk);
});

const exit = await new Promise((resolveExit) => {
  child.on("error", (error) => {
    resolveExit({ code: 1, signal: null, error: String(error) });
  });
  child.on("close", (code, signal) => {
    resolveExit({ code, signal, error: null });
  });
});

clearInterval(timer);
stdout.end();
stderr.end();

const endedAt = new Date().toISOString();
const endSnap = snapshot("end");
samples.push(endSnap);

let indexBytes = 0;
if (endSnap.indexMjs) {
  indexBytes = statSync(resolve(root, ".output/server/index.mjs")).size;
}

const meta = {
  startedAt,
  endedAt,
  childPid: child.pid,
  exitCode: exit.code,
  signal: exit.signal,
  spawnError: exit.error,
  indexBytes,
  start: startSnap,
  end: endSnap,
  samples,
  stdoutPath,
  stderrPath,
};
writeFileSync(metaPath, JSON.stringify(meta, null, 2));

try {
  if (existsSync(lockPath)) unlinkSync(lockPath);
} catch {
  // Keep going; a leftover lock is safer than overlapping builds.
}

console.log(
  `[phase47-harness] end=${endedAt} exit=${exit.code} signal=${exit.signal} index=${endSnap.indexMjs} bytes=${indexBytes}`,
);

if (exit.code !== 0 || !endSnap.indexMjs || indexBytes <= 0) {
  process.exit(exit.code && exit.code !== 0 ? exit.code : 1);
}
process.exit(0);
