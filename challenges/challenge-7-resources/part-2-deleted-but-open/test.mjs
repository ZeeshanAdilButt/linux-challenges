// Challenge 7, part 2: a holder writes 100 MB into sandbox/c7/p2/app.log and keeps it open.
// The test deletes the file, checks that du no longer counts it, runs who-holds-it.sh,
// then ends the holder by its PID and checks that nothing holds a deleted file any more.
// Run: node --test challenges/challenge-7-resources/part-2-deleted-but-open/test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick, isLinux } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "who-holds-it.sh");
const box = path.join(ROOT, "sandbox", "c7", "p2");
const log = path.join(box, "app.log");
const MB = 100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const availKb = () => Number(run(`df -Pk "${box}" | awk 'NR == 2 {print $4}'`).stdout.trim());

// The test's own view: PIDs that hold a deleted file under the box, from lsof or /proc.
function heldDeleted() {
  const real = fs.realpathSync(box) + path.sep;
  if (run("command -v lsof").code === 0) {
    return run("lsof -nP +L1 2>/dev/null").stdout.split("\n").filter((l) => l.includes(real)).map((l) => Number(l.trim().split(/\s+/)[1]));
  }
  const pids = [];
  for (const pid of fs.readdirSync("/proc").filter((d) => /^\d+$/.test(d))) {
    let fds = [];
    try { fds = fs.readdirSync(`/proc/${pid}/fd`); } catch { continue; }
    for (const fd of fds) {
      let target = "";
      try { target = fs.readlinkSync(`/proc/${pid}/fd/${fd}`); } catch { continue; }
      if (target.startsWith(real) && target.endsWith(" (deleted)")) pids.push(Number(pid));
    }
  }
  return pids;
}

let started;
let holder;
let sizeBefore;
let duAfterKb;
let found;
let answer;

before(() => {
  started = run(`bash "${path.join(here, "start-holder.sh")}" ${MB}`, { timeout: 60000 });
  if (started.code !== 0) return;
  holder = Number(fs.readFileSync(path.join(box, "holder.pid"), "utf8").trim());
  sizeBefore = fs.statSync(log).size;
  fs.rmSync(log);
  duAfterKb = Number(run(`du -sk "${box}"`).stdout.split(/\s+/)[0]);
  found = heldDeleted();
  answer = run(`bash "${script}" "${box}"`, { timeout: 30000 });
});

// The test started the holder, so it stops it by its PID if the last test did not.
after(() => {
  if (holder && alive(holder)) {
    try { process.kill(holder, "SIGTERM"); } catch { /* already gone */ }
  }
});

test("start-holder.sh starts a holder that wrote 100 MB into app.log", () => {
  assert.equal(started.code, 0, `start-holder.sh failed: ${started.stderr.trim()}. Read sandbox/c7/p2/holder.out.`);
  assert.ok(alive(holder), `The holder, PID ${holder}, is not running. Read sandbox/c7/p2/holder.out.`);
  assert.equal(sizeBefore, MB * 1024 * 1024, `app.log was ${sizeBefore} bytes before it was deleted; expected ${MB * 1024 * 1024}.`);
});

test("after rm, du no longer counts the file, but the holder still has it open", () => {
  assert.ok(duAfterKb < 1024, `du -sk sandbox/c7/p2 says ${duAfterKb} KiB after rm; the 100 MB file should no longer be counted.`);
  assert.ok(found.includes(holder), `Neither lsof +L1 nor /proc shows PID ${holder} holding a deleted file. Is lsof installed (lsof -v)? On Linux, ls -l /proc/${holder}/fd should show app.log (deleted).`);
});

test("who-holds-it.sh prints the holder's PID, the size and the path", () => {
  assert.equal(answer.code, 0, `who-holds-it.sh exited ${answer.code}: ${answer.stderr.trim()}`);
  const line = answer.stdout.split("\n").find((l) => l.trim().split(/\s+/)[0] === String(holder));
  assert.ok(line, `No line starts with the holder's PID, ${holder}. ls and du cannot see a deleted file: ask the processes with lsof -nP +L1, or read /proc/PID/fd on Linux. Your script printed:\n${answer.stdout || "(nothing)"}`);
  const [, size, ...name] = line.trim().split(/\s+/);
  assert.equal(Number(size), MB * 1024 * 1024, `The size on your line is ${size}; expected ${MB * 1024 * 1024} bytes. In lsof it is the SIZE/OFF column, the seventh.`);
  assert.match(name.join(" "), /app\.log/, "The path on your line should end in app.log (on Linux followed by (deleted)).");
  writeFact("c7.p2.held_mb", Number(size) / 1024 / 1024);
});

test("ending the holder by its PID gives the space back", async () => {
  assert.ok(alive(holder), "The holder already ended, so the space came back on its own. Run the test again.");
  const before = availKb();
  process.kill(holder, "SIGTERM");
  for (let i = 0; i < 50 && alive(holder); i += 1) await sleep(100);
  assert.ok(!alive(holder), `PID ${holder} is still running 5 s after SIGTERM.`);
  await sleep(500);
  const freed = Math.round((availKb() - before) / 1024);
  writeFact("c7.p2.freed_mb", freed);
  assert.deepEqual(heldDeleted(), [], "Something still holds a deleted file under sandbox/c7/p2. Run lsof -nP +L1 and read the PID column.");
  if (isLinux) {
    assert.ok(freed >= MB / 2, `df shows only ${freed} MB more free space after the holder ended; expected about ${MB}. Another program may have written to the disk at the same moment: run the test again.`);
  }
});
