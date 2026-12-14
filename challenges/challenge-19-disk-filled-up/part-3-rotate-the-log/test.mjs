// Challenge 19, part 3: rotate the access log. Your logrotate.conf must keep compressed copies and
// copytruncate, because the worker never reopens access.log. The first test reads the rule and runs
// anywhere. The second runs logrotate on a log of its own in sandbox/c19/test-p3, so it needs
// logrotate (Ubuntu has it; macOS does not). The last reads your own sandbox/c19/log.
// Run: node --test challenges/challenge-19-disk-filled-up/part-3-rotate-the-log/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { freshDir, startWorker, stopWorker, sleep } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const conf = pick(here, "logrotate.conf");
const rotate = path.join(here, "rotate.sh");
const ownLog = path.join(ROOT, "sandbox", "c19", "log");
const noLogrotate = run("command -v logrotate").code === 0 ? null : "needs logrotate: Ubuntu has it (sudo apt install logrotate if not); macOS has none";

/** The option lines inside the braces of the rule, comments left out. */
function options(text) {
  const inside = /\{([\s\S]*)\}/.exec(text)?.[1] ?? "";
  return inside.split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
}

test("logrotate.conf rotates access.log with compress, a rotate count and copytruncate", () => {
  const text = fs.readFileSync(conf, "utf8");
  assert.match(text, /^@LOGDIR@\/access\.log\s*\{/m, "The rule must start with @LOGDIR@/access.log {, so rotate.sh can put the real folder in.");
  const todo = text.split("\n").filter((l) => /TODO/.test(l));
  assert.equal(todo.length, 0, `logrotate.conf still has a TODO: ${todo[0]?.trim()}`);
  const opts = options(text);
  assert.ok(opts.includes("copytruncate"), "There is no copytruncate. The worker opened access.log once and never reopens it, so after a plain rename it would write into access.log.1 for ever.");
  assert.ok(opts.includes("compress"), "There is no compress, so every old copy stays at full size.");
  const n = opts.map((o) => /^rotate\s+(\d+)$/.exec(o)).find(Boolean);
  assert.ok(n && Number(n[1]) >= 1 && Number(n[1]) <= 30, "Keep between 1 and 30 old copies with a line such as: rotate 7");
  writeFact("c19.p3.copies_count", Number(n[1]));
});

test("logrotate with your rule leaves a .1.gz copy, and the worker goes on writing to access.log", async (t) => {
  if (noLogrotate) return t.skip(noLogrotate);
  const logdir = path.join(freshDir("test-p3"), "log");
  fs.mkdirSync(logdir, { recursive: true });
  fs.writeFileSync(path.join(logdir, "access.log"), "203.0.113.7 - - old line\n".repeat(80000));
  await startWorker(logdir, 0);
  t.after(() => stopWorker(logdir));
  const r = run(`bash "${rotate}" "${conf}" "${logdir}"`);
  assert.equal(r.code, 0, `logrotate failed with your rule: ${(r.stderr || r.stdout).trim()}`);
  assert.ok(fs.existsSync(path.join(logdir, "access.log.1.gz")), `There is no access.log.1.gz after logrotate -f. It printed: ${(r.stdout + r.stderr).trim()}`);
  const size1 = fs.statSync(path.join(logdir, "access.log")).size;
  await sleep(4500);
  const size2 = fs.statSync(path.join(logdir, "access.log")).size;
  assert.ok(size1 < 100000, `access.log is still ${size1} bytes after the rotation. copytruncate empties it in place.`);
  assert.ok(size2 > size1, "access.log did not grow in the 4 seconds after the rotation, so the worker writes somewhere else, most likely into the renamed access.log.1. Use copytruncate.");
});

test("in your sandbox/c19/log, access.log was rotated", (t) => {
  if (noLogrotate) return t.skip(noLogrotate);
  if (!fs.existsSync(ownLog)) return t.skip("run setup.sh first: bash challenges/challenge-19-disk-filled-up/setup.sh");
  assert.ok(fs.existsSync(path.join(ownLog, "access.log.1.gz")), "There is no sandbox/c19/log/access.log.1.gz yet. Run: bash challenges/challenge-19-disk-filled-up/part-3-rotate-the-log/rotate.sh");
  const size = fs.statSync(path.join(ownLog, "access.log")).size;
  writeFact("c19.p3.access_after_kb", Math.round(size / 1024));
  assert.ok(size < 10 * 1024 * 1024, `sandbox/c19/log/access.log is still ${Math.round(size / 1048576)} MiB.`);
});
