// Challenge 6, part 2: a port that another program holds, and a name that points nowhere.
// The test makes the clash itself: if nothing holds port 3006, it starts lnx-c6-squatter there.
// Then it starts daftar-api with your api.env, looks daftar.test up in your hosts file, and asks
// for /health by name with ask.sh. It stops what it started, by PID. It never touches /etc/hosts.
// Run: node --test challenges/challenge-6-network/part-2-port-and-name/test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readEnv, isLoopback, ownAddresses, held, holder, startApi, stop } from "../net-helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const envFile = pick(here, "api.env");
const hostsFile = pick(here, "hosts");
const CLASH = 3006;
let squatterPid;
let api;

before(async () => {
  if (!(await held(CLASH))) {
    const r = run(`bash "${path.join(here, "start-squatter.sh")}" ${CLASH}`);
    if (r.code === 0) squatterPid = Number(fs.readFileSync(path.join(ROOT, "sandbox", "c6", "squatter.pid"), "utf8").trim());
  }
});

after(async () => {
  await stop(api?.child);
  if (squatterPid) {
    try { process.kill(squatterPid, "SIGTERM"); } catch { /* already gone */ }
  }
});

test("the port in api.env is not held by another program", async () => {
  const env = readEnv(envFile);
  assert.match(env.PORT ?? "", /^[0-9]+$/, "api.env has no line PORT=NUMBER.");
  const port = Number(env.PORT);
  if (await held(port)) {
    const who = holder(port) ?? "a process this test cannot name";
    assert.fail(`Port ${port} is already held by ${who}. Find it yourself with lsof -i :${port} or ss -ltnp. If it is not daftar-api, it is not yours to stop: choose a free port in api.env. If it is your own daftar-api from a step by hand, stop it by its PID first.`);
  }
  writeFact("c6.p2.port_number", port);
});

test("daftar-api starts on the port in api.env", async () => {
  const env = readEnv(envFile);
  api = await startApi({ HOST: env.HOST ?? "127.0.0.1", PORT: env.PORT });
  assert.ok(api.started, `daftar-api did not start on port ${env.PORT}. It said: ${api.log}`);
});

test("daftar.test points to an address of this machine", () => {
  const r = run(`node "${path.join(here, "lookup.mjs")}" daftar.test "${hostsFile}"`);
  assert.notEqual(r.code, 2, "daftar.test is not in the hosts file, so the name points nowhere. Add a line: an address, then the name.");
  assert.equal(r.code, 0, `lookup.mjs failed: ${r.stderr.trim()}`);
  const address = r.stdout.trim().split(/\s+/)[0];
  const mine = isLoopback(address) || ownAddresses().includes(address);
  assert.ok(mine, `daftar.test points to ${address}, which is not an address of this machine, so a request waits for an answer that never comes. ${address.startsWith("192.0.2.") ? "192.0.2.0/24 is kept for documentation and examples, and leads nowhere. " : ""}daftar-api runs here: point the name to 127.0.0.1 in the hosts file.`);
});

test("ask.sh reaches daftar-api by its name", () => {
  assert.ok(api?.started, "daftar-api is not running, so there is nothing to ask. Fix the test above first.");
  const env = readEnv(envFile);
  const r = run(`bash "${path.join(here, "ask.sh")}" daftar.test ${env.PORT} /health`, { env: { LNX_HOSTS: hostsFile }, timeout: 15000 });
  assert.equal(r.code, 0, `bash ask.sh daftar.test ${env.PORT} /health exited ${r.code}. It said: ${(r.stdout + r.stderr).trim()}`);
  assert.match(r.stdout, /answered 200/, `ask.sh did not get 200. It said: ${r.stdout.trim()}`);
  writeFact("c6.p2.status_code", 200);
  const total = /answered 200 in (\d+) ms/.exec(r.stdout)?.[1];
  if (total) writeFact("c6.p2.total_ms", Number(total));
});
