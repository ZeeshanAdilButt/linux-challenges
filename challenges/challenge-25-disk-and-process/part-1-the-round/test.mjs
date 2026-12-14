// Challenge 25, the timed round: a full disk, a writer that will not stop, twenty orders to keep.
// The test reads the live shop with probe.mjs and changes nothing.
// With LNX_REFERENCE=1 it checks the recorded states in reference/ instead: every check must pass
// on state-fixed.json, and fail on state-broken.json (the writer and the disk) or on
// state-careless.json (the shop and the orders, which a careless fix loses), so no check passes by itself.
// Needs Linux for the live shop. Run:
//   node --test challenges/challenge-25-disk-and-process/part-1-the-round/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const reference = Boolean(process.env.LNX_REFERENCE);
const why = reference ? null : needs({ linux: true });
const load = (name) => JSON.parse(fs.readFileSync(path.join(here, "reference", name), "utf8"));
const TIME_BOX_MIN = 20;
const MB = 1024 * 1024;

let live = null;
async function state() {
  if (!live) {
    const { probe } = await import("./probe.mjs");
    live = await probe();
  }
  return live;
}

// Each check returns null when the mission is done, or a sentence that names the next thing to look at.
export const checks = {
  writer(s) {
    if (!s.setUp) return "sandbox/c25 does not exist. Run bash setup.sh in this folder first.";
    const w = s.writer;
    if (w.loggerFirst.length === 0 && w.loggerAfter2s.length > 0) return `lnx-c25-logger was gone, then came back as PID ${w.loggerAfter2s[0]} within 2 seconds. Something starts it again: read its parent with ps -o ppid= -p PID.`;
    if (w.loggerAfter2s.length > 0 && w.watchdog.length > 0) return `lnx-c25-logger still runs (PID ${w.loggerAfter2s[0]}). Stop it, and find out whether something starts it again: ps -o pid,ppid,cmd -p PID.`;
    if (w.loggerAfter2s.length > 0) return `lnx-c25-logger still runs (PID ${w.loggerAfter2s[0]}). Did it stop when you asked? grep SigIgn /proc/PID/status shows what it ignores.`;
    if (w.watchdog.length > 0) return `The writer is gone for now, but PID ${w.watchdog[0]} would start it again. Find which process is the writer's parent.`;
    return null;
  },
  shop(s) {
    if (!s.setUp) return "sandbox/c25 does not exist. Run bash setup.sh in this folder first.";
    const { pidAtStart, pidsNow } = s.shop;
    if (pidsNow.length === 0) return "The shop, lnx-c25-web, is not running. It had to keep running: run bash undo.sh and setup.sh, and stop only what writes and what restarts it.";
    if (!pidsNow.includes(pidAtStart)) return `The shop runs as PID ${pidsNow[0]}, not PID ${pidAtStart} as at the start: it was restarted. Free space without stopping it.`;
    return null;
  },
  space(s) {
    if (!s.setUp) return "sandbox/c25 does not exist. Run bash setup.sh in this folder first.";
    if (!s.disk.mounted) return "The small disk is not mounted on sandbox/c25/disk any more, and the orders were on it. Run bash undo.sh and setup.sh again.";
    const big = s.held.filter((h) => h.bytes > MB);
    if (s.disk.usePercent >= 34 && big.length > 0 && (s.disk.debugLogBytes ?? 0) < MB) return `The disk is ${s.disk.usePercent}% full, but du cannot see why. Ask the processes: lsof +L1, or ls -l /proc/PID/fd for your own processes.`;
    if (s.disk.usePercent >= 34) return `The disk is ${s.disk.usePercent}% full. Compare df -h sandbox/c25/disk with du -sh sandbox/c25/disk/*, and start with the biggest.`;
    if (big.length > 0) return `PID ${big[0].pid} still holds a deleted file of ${Math.round(big[0].bytes / MB)} MB on fd ${big[0].fd}.`;
    return null;
  },
  orders(s) {
    if (!s.setUp) return "sandbox/c25 does not exist. Run bash setup.sh in this folder first.";
    if (!s.orders.intact) return `${s.orders.count} files in the spool, and they do not all match the 20 unsent orders. They exist nowhere else: run bash undo.sh and setup.sh, and free space only from the logs.`;
    return null;
  },
};

for (const [mission, label, bad] of [
  ["writer", "process: the writer is stopped, and nothing starts it again", "state-broken.json"],
  ["shop", "process: the shop, lnx-c25-web, still runs with its first PID", "state-careless.json"],
  ["space", "disk: under a third full, and no big deleted file is held open", "state-broken.json"],
  ["orders", "data: all 20 unsent orders are there, unchanged", "state-careless.json"],
]) {
  test(label, { skip: why ?? false }, async () => {
    if (reference) {
      assert.equal(checks[mission](load("state-fixed.json")), null, `the fixed reference state fails the ${mission} check`);
      assert.notEqual(checks[mission](load(bad)), null, `${bad} passes the ${mission} check, so it proves nothing`);
      return;
    }
    const problem = checks[mission](await state());
    assert.equal(problem, null, problem ?? "");
  });
}

test("the round: every mission done, and the time it took", { skip: why ?? false }, async () => {
  const s = reference ? load("state-fixed.json") : await state();
  const done = Object.keys(checks).filter((m) => checks[m](s) === null).length;
  writeFact("c25.p1.missions_done_count", done);
  if (s.setUp) writeFact("c25.p1.disk_use_percent", s.disk.usePercent);
  assert.ok(s.startedAt, "setup.sh did not record a start time. Run it again after bash undo.sh.");
  const minutes = Math.round((s.probedAt - s.startedAt) / 6) / 10;
  writeFact("c25.p1.minutes_taken", minutes);
  assert.equal(done, 4, `${done} of 4 missions done after ${minutes} minutes. The tests above say which are left.`);
  if (minutes > TIME_BOX_MIN) console.log(`# all four done, in ${minutes} minutes: over the ${TIME_BOX_MIN}-minute time box (TIMED.md says how that is scored)`);
});
