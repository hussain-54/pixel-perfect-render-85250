import { appendFileSync } from "node:fs";
import { resolve } from "node:path";

const logPath = resolve(process.cwd(), "docs/qa/phase47/trace-exit.log");

function log(line) {
  appendFileSync(
    logPath,
    `${new Date().toISOString()} pid=${process.pid} ppid=${process.ppid} ${line}\n`,
  );
}

log(`START argv=${process.argv.slice(1).join(" ")}`);

process.on("exit", (code) => {
  log(`EVENT exit code=${code}`);
});
process.on("beforeExit", (code) => {
  log(`EVENT beforeExit code=${code}`);
});
process.on("uncaughtException", (error) => {
  log(`EVENT uncaughtException ${error && error.stack ? error.stack : error}`);
});
process.on("unhandledRejection", (reason) => {
  log(`EVENT unhandledRejection ${reason && reason.stack ? reason.stack : reason}`);
});
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) {
  process.on(signal, () => {
    log(`EVENT signal ${signal}`);
  });
}
