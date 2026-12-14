// Challenge 18, part 2: the bound address. daftar-api on the shop server must listen on every
// address of that machine, not on loopback only. The first test reads your web.env and runs on any
// machine. The second reads sandbox/c18/ss.txt, which setup.sh writes from ss -ltn inside the
// namespace, so it needs Linux and a run of setup.sh after your fix. No test calls sudo.
// Run: node --test challenges/challenge-18-page-will-not-load/part-2-the-bound-address/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const envFile = pick(here, "web.env");
const ssFile = path.join(ROOT, "sandbox", "c18", "ss.txt");
const SETUP = "bash challenges/challenge-18-page-will-not-load/setup.sh";
const loopback = (a) => /^127\./.test(a) || a === "::1" || a === "localhost" || a === "[::1]";

/** HOST and PORT from an env file, as setup.sh reads them. daftar-api's default HOST is 127.0.0.1. */
function readEnv(file) {
  const out = { HOST: "127.0.0.1", PORT: "3000" };
  for (const raw of fs.readFileSync(file, "utf8").split("\n")) {
    const m = /^(HOST|PORT)=(.*)$/.exec(raw.replace(/\r$/, ""));
    if (m && m[2].replace(/["' ]/g, "")) out[m[1]] = m[2].replace(/["' ]/g, "");
  }
  return out;
}

test("web.env binds daftar-api beyond loopback, on port 8080", () => {
  const env = readEnv(envFile);
  assert.equal(env.PORT, "8080", `web.env says PORT=${env.PORT}. The office asks for port 8080; keep PORT=8080.`);
  assert.ok(!loopback(env.HOST), `web.env says HOST=${env.HOST}, which is loopback: only the shop server itself could connect. Use 0.0.0.0, every address of the machine.`);
  writeFact("c18.p2.bind_name", env.HOST);
});

test("inside lnx-c18-web, ss -ltn shows daftar-api on 8080 beyond loopback", (t) => {
  const why = needs({ linux: true });
  if (why) return t.skip(why);
  assert.ok(fs.existsSync(ssFile), `There is no sandbox/c18/ss.txt. Run setup.sh after your change: ${SETUP}`);
  const local = fs.readFileSync(ssFile, "utf8").split("\n")
    .filter((l) => /^LISTEN/.test(l))
    .map((l) => l.trim().split(/\s+/)[3])
    .filter((a) => a && a.endsWith(":8080"));
  assert.notEqual(local.length, 0, `ss.txt shows nothing listening on port 8080 in the namespace. Read sandbox/c18/web.log for the error, then run ${SETUP} again.`);
  const wide = local.filter((a) => !loopback(a.slice(0, a.lastIndexOf(":"))));
  assert.notEqual(wide.length, 0, `In the namespace daftar-api listens on ${local.join(", ")}, loopback only. Did you run setup.sh again after changing web.env? It reads HOST only when it starts the server.`);
});
