// Challenge 25: read the state of the shop, the way the test sees it. It only reads.
// It looks twice, two seconds apart, for a writer that comes back.
// Run on Linux: node challenges/challenge-25-disk-and-process/part-1-the-round/probe.mjs
// It prints the state as JSON. reference/state-*.json have the same shape.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT } from "../../../toolkit/sh.mjs";

export const BOX = path.join(ROOT, "sandbox", "c25");
export const DISK = path.join(BOX, "disk");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (file) => { try { return fs.readFileSync(file, "utf8"); } catch { return null; } };

/** My own processes as { pid, cmd }, from /proc. */
function myProcesses() {
  const uid = process.getuid();
  const out = [];
  for (const d of fs.readdirSync("/proc").filter((x) => /^\d+$/.test(x))) {
    const status = read(`/proc/${d}/status`);
    if (!status || Number(status.match(/^Uid:\s+(\d+)/m)?.[1]) !== uid) continue;
    const cmd = (read(`/proc/${d}/cmdline`) ?? "").split("\0").filter(Boolean).join(" ");
    out.push({ pid: Number(d), cmd });
  }
  return out;
}
const named = (procs, name) => procs.filter((p) => p.cmd.startsWith(name)).map((p) => p.pid);

/** Open files under DISK that have no name any more: { pid, fd, bytes }. */
function heldDeleted(procs) {
  const real = fs.existsSync(DISK) ? fs.realpathSync(DISK) + path.sep : null;
  const held = [];
  if (!real) return held;
  for (const { pid } of procs) {
    let fds = [];
    try { fds = fs.readdirSync(`/proc/${pid}/fd`); } catch { continue; }
    for (const fd of fds) {
      let target = "";
      try { target = fs.readlinkSync(`/proc/${pid}/fd/${fd}`); } catch { continue; }
      if (!target.startsWith(real) || !target.endsWith(" (deleted)")) continue;
      let bytes = 0;
      try { bytes = fs.statSync(`/proc/${pid}/fd/${fd}`).size; } catch { /* gone */ }
      held.push({ pid, fd: Number(fd), bytes });
    }
  }
  return held;
}

function ordersIntact() {
  const manifest = read(path.join(BOX, ".orders.sha256"));
  if (!manifest) return { count: 0, intact: false };
  const lines = manifest.trim().split("\n");
  let good = 0;
  for (const line of lines) {
    const [sum, name] = line.trim().split(/\s+/);
    const body = (() => { try { return fs.readFileSync(path.join(DISK, "spool", name)); } catch { return null; } })();
    if (body && crypto.createHash("sha256").update(body).digest("hex") === sum) good += 1;
  }
  let count = 0;
  try { count = fs.readdirSync(path.join(DISK, "spool")).length; } catch { /* gone */ }
  return { count, intact: good === lines.length && count === lines.length };
}

export async function probe() {
  const started = Number(read(path.join(BOX, ".started")) ?? NaN);
  const webPid = Number(read(path.join(BOX, ".web.pid")) ?? NaN);
  const first = myProcesses();
  await sleep(2000);
  const procs = myProcesses();
  const mounts = (read("/proc/self/mounts") ?? "").split("\n").map((l) => l.split(" "));
  const real = fs.existsSync(DISK) ? fs.realpathSync(DISK) : DISK;
  const df = run(`df -Pk "${DISK}" 2>/dev/null | awk 'NR == 2 {print $5}'`).stdout.trim();
  const debug = (() => { try { return fs.statSync(path.join(DISK, "logs", "debug.log")).size; } catch { return null; } })();
  return {
    me: os.userInfo().username,
    setUp: fs.existsSync(BOX),
    startedAt: Number.isFinite(started) ? started : null,
    probedAt: Math.floor(Date.now() / 1000),
    disk: {
      mounted: mounts.some(([source, target]) => source === "lnx-c25-disk" && target === real),
      usePercent: Number(df.replace("%", "")) || 0,
      debugLogBytes: debug,
    },
    orders: ordersIntact(),
    shop: { pidAtStart: Number.isFinite(webPid) ? webPid : null, pidsNow: named(procs, "lnx-c25-web") },
    writer: {
      loggerFirst: named(first, "lnx-c25-logger"),
      loggerAfter2s: named(procs, "lnx-c25-logger"),
      watchdog: named(procs, "lnx-c25-watchdog"),
    },
    held: heldDeleted(procs),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await probe(), null, 2));
}
