// Challenge 6, part 1: daftar-api must answer on this machine's network address, not only on 127.0.0.1.
// The test reads HOST from your api.env, starts daftar-api with it on a free port, and connects to the
// machine's first non-loopback IPv4 address. It stops the server it started, by its PID.
// Run: node --test challenges/challenge-6-network/part-1-bound-address/test.mjs
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, freePort } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readEnv, isLoopback, lanAddress, probe, startApi, stop } from "../net-helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const envFile = pick(here, "api.env");
const lan = lanAddress();
let api;

after(async () => { await stop(api?.child); });

test("api.env sets a PORT for daftar-api", () => {
  assert.ok(fs.existsSync(envFile), `There is no ${envFile}. Restore it with: git checkout -- ${path.relative(process.cwd(), envFile)}`);
  const env = readEnv(envFile);
  assert.match(env.PORT ?? "", /^[0-9]+$/, "api.env has no line PORT=NUMBER. Keep PORT=3006.");
});

test("HOST in api.env is an address other machines can reach", () => {
  const env = readEnv(envFile);
  assert.ok(env.HOST, "api.env has no HOST line, so daftar-api listens on its default, 127.0.0.1, and only this machine can connect. Add a HOST line (chapter 10.2).");
  assert.ok(!isLoopback(env.HOST), `HOST=${env.HOST} is a loopback address: only this machine can use it. Use 0.0.0.0, every address, or this machine's network address from ip -br addr.`);
  writeFact("c6.p1.bind_host_name", env.HOST);
});

test("daftar-api answers /health on this machine's network address", async (t) => {
  if (!lan) return t.skip("this machine has no IPv4 address besides loopback right now. Join a network (Wi-Fi is enough) and run the test again.");
  const env = readEnv(envFile);
  const port = await freePort();
  api = await startApi({ HOST: env.HOST, PORT: String(port) });
  assert.ok(api.started, `daftar-api did not start with HOST=${env.HOST ?? "(not set)"}. It said: ${api.log}. If it says EADDRNOTAVAIL, HOST is not an address of this machine: check ip -br addr.`);
  const r = await probe(lan, port);
  const bound = env.HOST ?? "127.0.0.1";
  assert.notEqual(r.result, "refused", `Connection refused on ${lan}:${port}: nothing listens on that address, because daftar-api listens on ${bound}:${port}. See it with ss -ltn on Linux or lsof -nP -iTCP:${port} -sTCP:LISTEN, then change HOST in api.env.`);
  assert.notEqual(r.result, "timeout", `No answer from ${lan}:${port} within 3 seconds. The server listens, so something drops the packets: a firewall on this machine (chapter 10.6).`);
  assert.equal(r.result, "answered", `GET http://${lan}:${port}/health failed with ${r.code}.`);
  assert.equal(r.status, 200, `GET /health answered ${r.status}, not 200.`);
  writeFact("c6.p1.lan_status_code", r.status);
});
