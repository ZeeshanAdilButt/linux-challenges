// Challenge 15: stop.sh stops a worker that ignores SIGTERM and a keeper that starts it again,
// in the right order, and leaves the bystander running. The test starts its own copy on two free
// ports with setup.sh, runs your stop.sh, and checks the result. It cleans up what it started by PID.
// Runs on Linux and macOS. Run: node --test challenges/challenge-15-process-that-will-not-die/part-1-stop-it-the-right-way/test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick, freePort, waitForPort } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "stop.sh");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const refused = (p) => new Promise((resolve) => {
  const s = net.connect(p, "127.0.0.1", () => { s.destroy(); resolve(false); });
  s.on("error", () => resolve(true));
});
const readPid = (file) => (fs.existsSync(file) ? Number(fs.readFileSync(file, "utf8").trim()) : NaN);
const workerPids = (log) => (fs.existsSync(log) ? [...fs.readFileSync(log, "utf8").matchAll(/pid (\d+) listening/g)].map((m) => Number(m[1])) : []);

let port, bport, box, started, stop, keeperPid, workerPid, bystanderPid, stopMs, freeAfter;

before(async () => {
  port = await freePort();
  bport = await freePort();
  box = path.join(ROOT, "sandbox", "c15", `run-${port}`);
  started = run(`bash "${path.join(here, "setup.sh")}" ${port} ${bport}`);
  if (started.code !== 0) return;
  await waitForPort(port).catch(() => {});
  keeperPid = readPid(path.join(box, "keeper.pid"));
  bystanderPid = readPid(path.join(box, "bystander.pid"));
  workerPid = workerPids(path.join(box, "worker.log")).at(-1);
  const t0 = Date.now();
  stop = run(`bash "${script}" ${port}`, { timeout: 20000 });
  stopMs = Date.now() - t0;
  await sleep(2000);
  freeAfter = await refused(port);
});

// Everything below was started by this test, so it may stop it by PID if stop.sh did not.
after(() => {
  for (const pid of [keeperPid, ...workerPids(path.join(box ?? "", "worker.log")), bystanderPid]) {
    if (Number.isInteger(pid) && pid > 1 && alive(pid)) {
      try { process.kill(pid, "SIGKILL"); } catch { /* already gone */ }
    }
  }
});

test("setup.sh starts the keeper, the worker and the bystander", () => {
  assert.equal(started.code, 0, `setup.sh failed: ${started.stderr.trim()}. Run it by hand and read sandbox/c15/run-PORT/worker.log.`);
  assert.ok(keeperPid > 1 && workerPid > 1 && bystanderPid > 1, "setup.sh did not save the PIDs. Do not edit setup.sh; get a fresh copy from the template.");
});

test("stop.sh exits 0 and names the worker and its parent", () => {
  assert.equal(stop?.code, 0, `stop.sh ${port} exited with ${stop?.code}. Its output was: ${(stop?.stdout ?? "").trim() || "(nothing)"} ${(stop?.stderr ?? "").trim()}. Finish TODO 1 to 5.`);
  assert.match(stop.stdout, new RegExp(`\\b${workerPid}\\b`), `The output does not name PID ${workerPid}, the worker on port ${port}. Print what you found with ps (TODO 2).`);
  assert.match(stop.stdout, new RegExp(`\\b${keeperPid}\\b`), `The output does not name PID ${keeperPid}, the worker's parent. Read it with ps -o ppid= -p PID (TODO 2).`);
});

test("the keeper is gone, so nothing starts the worker again", () => {
  assert.ok(!alive(keeperPid), `The keeper, PID ${keeperPid}, is still running. Stop the parent first with kill -TERM (TODO 3), or it starts a new worker one second after the old one ends.`);
});

test("the port is free and stays free", () => {
  const all = workerPids(path.join(box, "worker.log"));
  assert.ok(freeAfter, `Port ${port} is held again 2 s after stop.sh ended. The worker PIDs so far: ${all.join(", ")}. A new PID means the keeper started it again: stop the parent first.`);
  assert.ok(!alive(workerPid), `The worker, PID ${workerPid}, is still running. It ignores SIGTERM, so after a short wait send SIGKILL (TODO 4).`);
});

test("the worker was asked with SIGTERM before it was forced", () => {
  const log = fs.existsSync(path.join(box, "worker.log")) ? fs.readFileSync(path.join(box, "worker.log"), "utf8") : "";
  assert.match(log, new RegExp(`pid ${workerPid} ignored SIGTERM`), `worker.log has no 'pid ${workerPid} ignored SIGTERM' line, so the worker never got SIGTERM. Ask first with kill -TERM, then wait, then use kill -KILL (TODO 4).`);
  assert.equal(workerPids(path.join(box, "worker.log")).length, 1, "The worker was started more than once while stop.sh ran. Stop the keeper before you stop the worker.");
  writeFact("c15.p1.stop_ms", stopMs);
});

test("the bystander on the other port still runs", async () => {
  assert.ok(alive(bystanderPid), `The bystander, PID ${bystanderPid}, was stopped too. Did stop.sh use pkill, killall or a name? Stop only the PIDs that belong to the port.`);
  assert.ok(!(await refused(bport)), `Nothing answers on the bystander's port ${bport} any more. Leave it running.`);
});

test("stop.sh never stops a process by its name", () => {
  const code = fs.readFileSync(script, "utf8").split("\n").filter((line) => !/^\s*#/.test(line)).join("\n");
  assert.doesNotMatch(code, /\b(pkill|killall)\b/, "stop.sh uses pkill or killall. A name can match programs that are not yours, such as the bystander. Use the PID from the port.");
});
