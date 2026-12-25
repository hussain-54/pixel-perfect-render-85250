/**
 * Phase 5.2 production-build runner.
 * Spawns Vite directly so a parent-shell kill still leaves heartbeat evidence.
 * Never writes .output/server/index.mjs.
 */
import { spawn } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { freemem, totalmem } from "node:os";

const root = process.cwd();
const outDir = resolve(root, "docs/qa/phase5_2");
mkdirSync(outDir, { recursive: true });

const stdoutPath = join(outDir, "build-stdout.txt");
const stderrPath = join(outDir, "build-stderr.txt");
const metaPath = join(outDir, "build-meta.json");
const heartbeatPath = join(outDir, "build-heartbeat.txt");

function snap(label) {
  return {
    label,
    at: new Date().toISOString(),
    freeMb: Math.round(freemem() / 1024 / 1024),
    totalMb: Math.round(totalmem() / 1024 / 1024),
    serverDir: existsSync(resolve(root, ".output/server")),
    indexMjs: existsSync(resolve(root, ".output/server/index.mjs")),
    nitroJson: existsSync(resolve(root, ".output/nitro.json")),
  };
}

const samples = [snap("start")];
writeFileSync(
  join(outDir, "build-start.txt"),
  `PHASE52_BUILD_START=${samples[0].at}\nfreeMb=${samples[0].freeMb}\n`,
);

const stdout = createWriteStream(stdoutPath);
const stderr = createWriteStream(stderrPath);
const viteJs = resolve(root, "node_modules/vite/bin/vite.js");
const child = spawn(process.execPath, [viteJs, "build"], {
  cwd: root,
  env: process.env,
  stdio: ["ignore", "pipe", "pipe"],
  windowsHide: true,
});

writeFileSync(
  heartbeatPath,
  `[phase52-build] spawned pid=${child.pid ?? "none"} at ${new Date().toISOString()}\n`,
);

const timer = setInterval(() => {
  const sample = snap("sample");
  samples.push(sample);
  const line = `[phase52-build] hb ${sample.at} freeMb=${sample.freeMb} index=${sample.indexMjs} nitro=${sample.nitroJson}\n`;
  writeFileSync(heartbeatPath, line);
  process.stdout.write(line);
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
  child.on("error", (error) => resolveExit({ code: 1, signal: null, error: String(error) }));
  child.on("close", (code, signal) => resolveExit({ code, signal, error: null }));
});

clearInterval(timer);
stdout.end();
stderr.end();

let assertExit = 1;
if (exit.code === 0) {
  const assertChild = spawn(
    process.execPath,
    [resolve(root, "scripts/assert-production-build.mjs")],
    {
      cwd: root,
      stdio: "inherit",
    },
  );
  assertExit = await new Promise((resolveExit) => {
    assertChild.on("error", () => resolveExit(1));
    assertChild.on("close", (code) => resolveExit(code ?? 1));
  });
}

const end = snap("end");
samples.push(end);
let indexBytes = 0;
if (end.indexMjs) indexBytes = statSync(resolve(root, ".output/server/index.mjs")).size;

const meta = {
  startedAt: samples[0].at,
  endedAt: end.at,
  childPid: child.pid,
  exitCode: exit.code,
  signal: exit.signal,
  spawnError: exit.error,
  assertExit,
  indexBytes,
  start: samples[0],
  end,
  samples,
};
writeFileSync(metaPath, JSON.stringify(meta, null, 2));
writeFileSync(
  join(outDir, "build-exit.txt"),
  `PHASE52_BUILD_EXIT=${exit.code}\nSIGNAL=${exit.signal}\nASSERT_EXIT=${assertExit}\nINDEX=${end.indexMjs}\nBYTES=${indexBytes}\n`,
);

console.log(
  `[phase52-build] end=${end.at} exit=${exit.code} signal=${exit.signal} assert=${assertExit} index=${end.indexMjs} bytes=${indexBytes}`,
);

if (exit.code !== 0 || assertExit !== 0 || !end.indexMjs || indexBytes <= 0) {
  process.exit(exit.code && exit.code !== 0 ? exit.code : 1);
}
