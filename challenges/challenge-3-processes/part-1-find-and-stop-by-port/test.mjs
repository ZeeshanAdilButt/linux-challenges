// Challenge 3, part 1: stop-by-port.sh finds the process that holds a port and stops it with SIGTERM.
// The test starts its own stray on a free port, runs your script, and checks that the port is free
// and that the stray ended by SIGTERM (exit status 143), not by SIGKILL (137).
// Run: node --test challenges/challenge-3-processes/part-1-find-and-stop-by-port/test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick, freePort, waitForPort } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "stop-by-port.sh");
const box = path.join(ROOT, "sandbox", "c3");
const pidFile = path.join(box, "stray.pid");
const exitFile = path.join(box, "stray.exit");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let port;
let strayPid;
let started;
let stop;
let exitStatus;

function refused(p) {
  return new Promise((resolve) => {
    const s = net.connect(p, "127.0.0.1", () => { s.destroy(); resolve(false); });
    s.on("error", () => resolve(true));
  });
}

before(async () => {
  port = await freePort();
  started = run(`bash "${path.join(here, "start-stray.sh")}" ${port}`);
  if (started.code !== 0) return;
  await waitForPort(port).catch(() => {});
  strayPid = Number(fs.readFileSync(pidFile, "utf8").trim());
  stop = run(`bash "${script}" ${port}`, { timeout: 15000 });
  for (let i = 0; i < 30 && !fs.existsSync(exitFile); i += 1) await sleep(100);
  if (fs.existsSync(exitFile)) exitStatus = Number(fs.readFileSync(exitFile, "utf8").trim());
});

// The test started the stray, so it may stop it by its PID if your script did not.
after(() => {
  if (strayPid && !fs.existsSync(exitFile)) {
    try { process.kill(strayPid, "SIGKILL"); } catch { /* already gone */ }
  }
});

test("start-stray.sh starts a stray that holds a port", () => {
  assert.equal(started.code, 0, `start-stray.sh failed: ${started.stderr.trim()}. Check that node is on your PATH and that sandbox/c3 can be written.`);
  assert.ok(Number.isInteger(strayPid) && strayPid > 1, "sandbox/c3/stray.pid holds no PID. Run bash start-stray.sh by hand and read sandbox/c3/stray.log.");
});

test("stop-by-port.sh exits 0 and names the PID it stopped", () => {
  assert.equal(stop?.code, 0, `stop-by-port.sh ${port} exited with ${stop?.code}. Its output was: ${(stop?.stdout ?? "").trim() || "(nothing)"} ${(stop?.stderr ?? "").trim()}. Finish TODO 1 to 4.`);
  assert.match(stop.stdout, new RegExp(`\\b${strayPid}\\b`), `The output does not name PID ${strayPid}, the process on port ${port}. Print the PID you found (TODO 2).`);
});

test("the port is free afterwards", async () => {
  assert.ok(await refused(port), `Something still listens on port ${port}. Check with: lsof -i :${port} (or ss -ltnp on Linux).`);
});

test("the stray ended by SIGTERM (143), not SIGKILL (137)", () => {
  assert.notEqual(exitStatus, undefined, "The stray has not ended. Send it SIGTERM with kill -TERM PID (TODO 3).");
  assert.notEqual(exitStatus, 137, "The stray ended with 137, which is 128 + 9: SIGKILL. Use kill -TERM, not kill -9, and let the program clean up.");
  assert.equal(exitStatus, 143, `The stray ended with ${exitStatus}. 143 is 128 + 15, SIGTERM. Check which signal your script sends.`);
  writeFact("c3.p1.exit_code", exitStatus);
});

test("stop-by-port.sh says so and exits 1 when nothing listens", async () => {
  const empty = await freePort();
  const r = run(`bash "${script}" ${empty}`);
  assert.equal(r.code, 1, `With nothing on port ${empty}, the script should exit 1, and it exited ${r.code}.`);
  assert.match(r.stdout + r.stderr, /nothing listens/, "Print 'nothing listens on port PORT' when no PID is found.");
});
