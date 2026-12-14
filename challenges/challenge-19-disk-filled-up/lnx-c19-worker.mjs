// lnx-c19-worker: the shop worker of challenge 19. It opens its two logs once, at the start, and
// writes one line to each every 2 seconds. It never reopens them, like many real programs.
// Usage: node lnx-c19-worker.mjs LOGDIR     (LNX_C19_FILL_MB=N first writes N MiB into debug.log)
// It writes its PID to LOGDIR/worker.pid, ends on SIGTERM, and ends by itself after one hour.
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve(process.argv[2] ?? "sandbox/c19/log");
if (!dir.includes(`${path.sep}sandbox${path.sep}c19`)) {
  process.stderr.write(`lnx-c19-worker: refusing to write outside sandbox/c19: ${dir}\n`);
  process.exit(2);
}
fs.mkdirSync(dir, { recursive: true });
const debug = fs.openSync(path.join(dir, "debug.log"), "a");
const access = fs.openSync(path.join(dir, "access.log"), "a");
const fill = Number(process.env.LNX_C19_FILL_MB ?? 0);
const chunk = Buffer.alloc(1024 * 1024, "debug ".repeat(10) + "\n");
for (let i = 0; i < fill; i += 1) fs.writeSync(debug, chunk);
fs.writeFileSync(path.join(dir, "worker.pid"), `${process.pid}\n`);
process.stdout.write(`lnx-c19-worker ${process.pid} writes to ${dir}/debug.log and access.log\n`);

const tick = () => {
  const now = new Date().toISOString();
  fs.writeSync(debug, `${now} debug tick\n`);
  fs.writeSync(access, `203.0.113.7 - - [${now}] "GET / HTTP/1.1" 200 512\n`);
};
tick();
const timer = setInterval(tick, 2000);
setTimeout(() => process.exit(0), 3600 * 1000).unref();
process.on("SIGTERM", () => { clearInterval(timer); process.exit(0); });
