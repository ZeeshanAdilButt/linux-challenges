// Challenge 3, part 2: daftar-api stops cleanly on SIGTERM.
// The test starts the server on a free port, starts GET /slow?ms=1500, sends SIGTERM while that
// request is running, and checks: the slow request still gets 200, new connections are refused
// while the server finishes, and the server exits with code 0. It saves the stop time as c3.p2.stop_ms.
// Run: node --test challenges/challenge-3-processes/part-2-clean-shutdown/test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, pick, freePort, waitForPort, sandbox } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
// Your file is daftar-api/server.mjs at the root of the repository. The reference run checks reference/server.mjs.
const serverFile = process.env.LNX_REFERENCE ? pick(here, "server.mjs") : path.join(ROOT, "daftar-api", "server.mjs");
const SLOW_MS = 1500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let child;
let port;
let healthStatus;
let slow;            // { status, body } or { error }
let refusedWhileDraining;
let aliveWhenRefused;
let exit;            // { code, signal, ms }
let output = "";

function get(p, pathName) {
  return new Promise((resolve) => {
    const req = http.get({ host: "127.0.0.1", port: p, path: pathName }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (c) => { body += c; });
      res.on("end", () => resolve({ status: res.statusCode, body }));
    });
    req.on("error", (err) => resolve({ error: err.code ?? err.message }));
  });
}

function refused(p) {
  return new Promise((resolve) => {
    const s = net.connect(p, "127.0.0.1", () => { s.destroy(); resolve(false); });
    s.on("error", () => resolve(true));
  });
}

before(async () => {
  port = await freePort();
  child = spawn(process.execPath, [serverFile], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), HOST: "127.0.0.1", DATA_DIR: path.join(sandbox(3), "data"), DRAIN_MS: "2000" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (c) => { output += c; });
  child.stderr.on("data", (c) => { output += c; });
  const exited = new Promise((resolve) => child.on("exit", (code, signal) => resolve({ code, signal })));
  await waitForPort(port).catch(() => {});
  healthStatus = (await get(port, "/health")).status;

  const slowDone = get(port, `/slow?ms=${SLOW_MS}`);
  await sleep(300);                      // the slow request is now running inside the server
  const sentAt = Date.now();
  child.kill("SIGTERM");
  await sleep(200);
  refusedWhileDraining = await refused(port);
  aliveWhenRefused = child.exitCode === null && child.signalCode === null;
  slow = await slowDone;
  const timeout = sleep(6000).then(() => ({ code: null, signal: "still running after 6 s" }));
  const ended = await Promise.race([exited, timeout]);
  exit = { ...ended, ms: Date.now() - sentAt };
});

// The test started the server, so it may stop it by its PID if it is still running.
after(() => {
  if (child && child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
});

test("daftar-api starts and answers /health", () => {
  assert.equal(healthStatus, 200, `GET /health did not answer 200. Run: PORT=${port} node daftar-api/server.mjs and read the error. Output: ${output.trim()}`);
});

test("a request that is running when SIGTERM arrives still gets 200", () => {
  assert.equal(slow?.status, 200, `GET /slow?ms=${SLOW_MS} got ${slow?.status ?? slow?.error}. The server ended before it answered: without a SIGTERM handler, Node.js exits at once. Add process.on('SIGTERM', ...) at the comment in daftar-api/server.mjs.`);
});

test("while it finishes, the server is still running but refuses new connections", () => {
  assert.ok(aliveWhenRefused, "The server had already ended 200 ms after SIGTERM, so it did not wait for the slow request. Call server.close() in your handler instead of exiting.");
  assert.ok(refusedWhileDraining, "A new connection was accepted after SIGTERM. Call server.close() first in your handler, so the server stops listening.");
});

test("the server exits with code 0, not 143, within DRAIN_MS", () => {
  assert.notEqual(exit.code, 143, "Exit code 143 is 128 + 15: SIGTERM's default action ended the server. Add a handler.");
  assert.equal(exit.signal, null, `The server was ended by ${exit.signal}. Add a SIGTERM handler that lets Node.js exit by itself.`);
  assert.equal(exit.code, 0, `The server exited with ${exit.code}. Set process.exitCode = 0 in the server.close() callback. Exit 1 means requests were still running after DRAIN_MS. Output: ${output.trim()}`);
  assert.ok(exit.ms < 2000 + 500, `The stop took ${exit.ms} ms, longer than DRAIN_MS (2000). Check for keep-alive connections: call server.closeIdleConnections().`);
  writeFact("c3.p2.stop_ms", exit.ms);
  writeFact("c3.p2.exit_code", exit.code);
});
