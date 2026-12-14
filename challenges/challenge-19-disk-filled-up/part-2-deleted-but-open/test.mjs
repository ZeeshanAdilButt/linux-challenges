// Challenge 19, part 2: deleted but still open. free-held.sh must get the space back from a deleted
// debug.log and leave a shop worker running. The first two tests run anywhere with lsof (macOS
// included) or /proc: they start a worker of their own in sandbox/c19/test-p2. The last one reads
// your own sandbox/c19/log, and skips until you have run setup.sh.
// Run: node --test challenges/challenge-19-disk-filled-up/part-2-deleted-but-open/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { freshDir, startWorker, stopWorker, workerPid, heldDeleted, waitForSize, sleep } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "free-held.sh");
const ownLog = path.join(ROOT, "sandbox", "c19", "log");
const MiB = 1024 * 1024;

test("free-held.sh is executable, has no TODO left and bash can read it", () => {
  assert.ok(fs.statSync(script).mode & 0o100, "free-held.sh is not executable. Fix with: chmod u+x free-held.sh");
  const syntax = run(`bash -n "${script}"`);
  assert.equal(syntax.code, 0, `bash cannot read the script: ${syntax.stderr.trim()}`);
  const todo = fs.readFileSync(script, "utf8").split("\n").filter((l) => /TODO/.test(l));
  assert.equal(todo.length, 0, `free-held.sh still has a TODO: ${todo[0]?.trim()}`);
});

test("free-held.sh frees a deleted log that the worker holds, and a worker still runs", async (t) => {
  const logdir = path.join(freshDir("test-p2"), "log");
  const old = await startWorker(logdir, 20);
  t.after(() => stopWorker(logdir));
  assert.ok(await waitForSize(path.join(logdir, "debug.log"), 20 * MiB), "The test worker did not write its 20 MiB debug.log.");
  fs.rmSync(path.join(logdir, "debug.log"));
  const before = heldDeleted(logdir).filter((h) => h.bytes > MiB);
  assert.ok(before.length > 0, "The test could not see its own deleted debug.log as held open. Is lsof installed? lsof -v");
  writeFact("c19.p2.held_mb", Math.round(before[0].bytes / MiB));
  const r = run(`bash "${script}" "${logdir}"`, { timeout: 20000 });
  assert.equal(r.code, 0, `free-held.sh failed: ${(r.stderr || r.stdout).trim()}`);
  assert.match(r.stdout, new RegExp(`PID ${old}\\b`), `free-held.sh did not report the holder, PID ${old}. It printed: ${r.stdout.trim() || "(nothing)"}`);
  await sleep(500);
  const after = heldDeleted(logdir).filter((h) => h.bytes > MiB);
  assert.equal(after.length, 0, `A process still holds the deleted debug.log: PID ${after[0]?.pid}, ${after[0]?.bytes} bytes. The space comes back only when it closes the file.`);
  const now = workerPid(logdir);
  assert.ok(now, "The space is back, but no shop worker runs any more. A kill ends the shop too. Restart it with restart-worker.sh LOGDIR instead.");
  assert.notEqual(now, old, `The worker still has its old PID ${old}, so it was not restarted.`);
});

test("in your sandbox/c19/log, no deleted file is held and the worker runs", (t) => {
  if (!fs.existsSync(ownLog)) return t.skip("run setup.sh first: bash challenges/challenge-19-disk-filled-up/setup.sh");
  const held = heldDeleted(fs.realpathSync(ownLog)).filter((h) => h.bytes > MiB);
  assert.equal(held.length, 0, `PID ${held[0]?.pid} still holds ${held[0]?.name}, ${Math.round((held[0]?.bytes ?? 0) / MiB)} MiB, deleted. Run: bash challenges/challenge-19-disk-filled-up/part-2-deleted-but-open/free-held.sh`);
  assert.ok(workerPid(ownLog), "No shop worker runs in sandbox/c19/log. Start it with: bash challenges/challenge-19-disk-filled-up/restart-worker.sh");
});
