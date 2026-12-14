// Challenge 18, part 3: the firewall, and the proof. firewall.sh must not drop port 8080 any more,
// the running rules in the namespace must agree, and the shop must answer 200 by its name from your
// machine. The first test reads firewall.sh and runs anywhere. The others need Linux and a run of
// setup.sh after your fix: they read sandbox/c18/rules.txt and run ask.sh. No test calls sudo.
// Run: node --test challenges/challenge-18-page-will-not-load/part-3-the-firewall/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const firewall = pick(here, "firewall.sh");
const rulesFile = path.join(ROOT, "sandbox", "c18", "rules.txt");
const ask = path.join(here, "..", "ask.sh");
const SETUP = "bash challenges/challenge-18-page-will-not-load/setup.sh";
const PORT = 8080;

/** Lines that drop or reject a TCP port range containing port, comments left out. */
export function blockingLines(text, port) {
  return text.split("\n")
    .filter((line) => !/^\s*#/.test(line))
    .filter((line) => /-j\s+(DROP|REJECT)\b/.test(line))
    .filter((line) => {
      const m = /--dport\s+(\d+)(?::(\d+))?/.exec(line);
      if (!m) return /-p\s+tcp\b/.test(line) || !/-p\s+/.test(line);
      const lo = Number(m[1]);
      const hi = m[2] === undefined ? lo : Number(m[2]);
      return port >= lo && port <= hi;
    });
}

test("firewall.sh no longer drops port 8080, and keeps its guard and the SSH rule", () => {
  const text = fs.readFileSync(firewall, "utf8");
  const lines = blockingLines(text, PORT);
  assert.equal(lines.length, 0, `firewall.sh still drops or rejects port ${PORT}: ${lines.map((l) => l.trim()).join(" | ")}. Remove that line, so the rule does not come back at the next setup.`);
  assert.match(text, /ip netns identify/, "firewall.sh lost its guard, the check that it runs only inside lnx-c18-web. Put the first if block back.");
  assert.match(text, /--dport 22 -j ACCEPT/, "firewall.sh lost its SSH rule. Keep it: a stricter firewall must never lock you out.");
});

test("the running rules inside lnx-c18-web do not drop port 8080", (t) => {
  const why = needs({ linux: true });
  if (why) return t.skip(why);
  assert.ok(fs.existsSync(rulesFile), `There is no sandbox/c18/rules.txt. Run setup.sh after your change: ${SETUP}`);
  const lines = blockingLines(fs.readFileSync(rulesFile, "utf8"), PORT);
  assert.equal(lines.length, 0, `The live rules still drop port ${PORT}: ${lines.join(" | ")}. Run ${SETUP} again; it loads firewall.sh afresh.`);
});

test("from your machine, shop.lnx-c18.test:8080 answers 200 from 10.18.0.2", (t) => {
  const why = needs({ linux: true });
  if (why) return t.skip(why);
  const r = run(`bash "${ask}" --save`, { timeout: 15000 });
  const line = r.stdout.split("\n")[1] ?? "";
  const [code, address] = line.trim().split(/\s+/);
  assert.notEqual(r.code, 28, `curl timed out. With the right address, a timeout means something drops the packets: read ${rulesFile}, or the name in part 1 is still wrong. ask.sh said: ${r.stdout.trim()}`);
  assert.notEqual(r.code, 7, `curl was refused: nothing listens on 10.18.0.2:8080 for you. Check part 2 and sandbox/c18/web.log. ask.sh said: ${r.stdout.trim()}`);
  assert.equal(r.code, 0, `ask.sh failed with exit ${r.code}: ${r.stdout.trim()}`);
  assert.equal(code, "200", `GET /health answered ${code}, not 200.`);
  assert.equal(address, "10.18.0.2", `The answer came from ${address}, not from the shop server 10.18.0.2.`);
  writeFact("c18.p3.status_code", Number(code));
});
