// Challenge 7, part 3: daftar-api holds 100 MB through GET /alloc?mb=100, and resources.sh
// must read its RSS, the machine's available memory (Linux) and the load against the cores.
// The test compares each number with its own reading, taken at the same moment.
// Run: node --test challenges/challenge-7-resources/part-3-memory-and-load/test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, start, ROOT, pick, needs, freePort, waitForPort } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "resources.sh");
const HOLD = 100;

const get = (port, p) => new Promise((resolve, reject) => {
  http.get({ host: "127.0.0.1", port, path: p }, (res) => {
    let body = "";
    res.on("data", (c) => { body += c; });
    res.on("end", () => resolve(body));
  }).on("error", reject);
});
const meminfo = () => Object.fromEntries(
  fs.readFileSync("/proc/meminfo", "utf8").split("\n").filter(Boolean)
    .map((l) => { const [k, v] = l.split(":"); return [k.trim(), Number.parseInt(v, 10)]; }),
);

let server;
let pid;
let held = "";
let out = {};
let raw;
let truth = {};

before(async () => {
  const port = await freePort();
  // exec makes node replace bash, so the PID the test holds is the server itself.
  server = start(`exec node daftar-api/server.mjs`, { env: { PORT: String(port), DATA_DIR: path.join(ROOT, "sandbox", "c7", "p3") } });
  pid = server.pid;
  await waitForPort(port);
  held = await get(port, `/alloc?mb=${HOLD}`);
  raw = run(`bash "${script}" ${pid}`);
  truth.rssKb = Number(run(`ps -o rss= -p ${pid}`).stdout.trim());
  truth.load1 = os.loadavg()[0];
  if (fs.existsSync("/proc/meminfo")) truth.mem = meminfo();
  out = Object.fromEntries(raw.stdout.split("\n").filter((l) => l.includes("=")).map((l) => l.split("=").map((s) => s.trim())));
});

// The test started daftar-api, so it stops it by its PID.
after(() => {
  if (pid) { try { process.kill(pid, "SIGTERM"); } catch { /* already gone */ } }
});

test("daftar-api holds 100 MB after GET /alloc?mb=100", () => {
  assert.match(held, new RegExp(`holding ${HOLD} MB`), `GET /alloc?mb=${HOLD} answered ${JSON.stringify(held)}. Check that daftar-api/server.mjs has the /alloc route.`);
  assert.ok(truth.rssKb / 1024 >= HOLD, `ps says the server's RSS is ${Math.round(truth.rssKb / 1024)} MB, less than the ${HOLD} MB it holds.`);
});

test("rss_mb is the server's resident memory in MB", () => {
  assert.equal(raw.code, 0, `resources.sh exited ${raw.code}: ${raw.stderr.trim()}`);
  const want = truth.rssKb / 1024;
  const got = Number(out.rss_mb);
  assert.ok(Math.abs(got - want) <= Math.max(5, want * 0.05), `rss_mb=${out.rss_mb}, but ps -o rss= -p ${pid} says ${truth.rssKb} KiB, about ${Math.round(want)} MB. ps prints KiB: divide by 1024 (TODO 1).`);
  writeFact("c7.p3.rss_mb", Math.round(want));
});

test("available_mb is the available column, not the free one", (t) => {
  const why = needs({ linux: true });
  if (why) return t.skip(why);
  const avail = truth.mem.MemAvailable / 1024;
  const free = truth.mem.MemFree / 1024;
  const got = Number(out.available_mb);
  const near = (a, b) => Math.abs(a - b) <= Math.max(64, b * 0.05);
  if (near(got, free) && !near(got, avail)) {
    assert.fail(`available_mb=${out.available_mb} is the free column (MemFree, ${Math.round(free)} MB). Memory used as page cache can be given back, so read available (MemAvailable, ${Math.round(avail)} MB): the seventh field of free -m (TODO 2).`);
  }
  assert.ok(near(got, avail), `available_mb=${out.available_mb}, but MemAvailable in /proc/meminfo is ${Math.round(avail)} MB.`);
  writeFact("c7.p3.available_mb", Math.round(avail));
  writeFact("c7.p3.free_mb", Math.round(free));
});

test("load1, cores and per_core match this machine", () => {
  const cores = Number(out.cores);
  const allowed = [os.availableParallelism(), os.cpus().length];
  assert.ok(allowed.includes(cores), `cores=${out.cores}, but this machine has ${allowed[0]}. Use nproc on Linux, sysctl -n hw.ncpu on macOS (TODO 3).`);
  const load1 = Number(out.load1);
  assert.ok(Math.abs(load1 - truth.load1) <= 0.5 + truth.load1 * 0.1, `load1=${out.load1}, but the 1-minute load is ${truth.load1.toFixed(2)}. Read the first field of /proc/loadavg (TODO 3).`);
  assert.ok(Math.abs(Number(out.per_core) - load1 / cores) < 0.02, `per_core=${out.per_core}, but ${load1} / ${cores} is ${(load1 / cores).toFixed(2)}.`);
  writeFact("c7.p3.load1_avg", Math.round(truth.load1 * 100) / 100);
  writeFact("c7.p3.cores_count", cores);
});
