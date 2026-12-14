// Challenge 6, part 3: a port blocked by a firewall rule inside a network namespace.
// The test never calls sudo. It reads the namespace and the host end of the cable with ip,
// asks daftar-api inside for /health on 10.66.0.2:3006, and reads your firewall.sh. Linux only.
// Run: node --test challenges/challenge-6-network/part-3-blocked-port-in-a-namespace/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { probe } from "../net-helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const firewall = pick(here, "firewall.sh");
const why = needs({ linux: true });
const NS = "lnx-c6-ns";
const HOST_IF = "lnx-c6-veth0";
const NS_IP = "10.66.0.2";
const PORT = 3006;
const SETUP = "bash challenges/challenge-6-network/part-3-blocked-port-in-a-namespace/setup-ns.sh";
const RULES = `sudo ip netns exec ${NS} iptables -L INPUT -n -v --line-numbers`;

/** The firewall.sh lines that drop or reject a TCP port range containing port. */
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

test(`the namespace ${NS} exists`, (t) => {
  if (why) return t.skip(why);
  const r = run("ip netns list");
  assert.match(r.stdout, new RegExp(`^${NS}\\b`, "m"), `There is no namespace ${NS}. Read setup-ns.sh, then run: ${SETUP}`);
});

test(`the host end of the cable, ${HOST_IF}, has 10.66.0.1`, (t) => {
  if (why) return t.skip(why);
  const r = run(`ip -4 -o addr show dev ${HOST_IF}`);
  assert.equal(r.code, 0, `There is no interface ${HOST_IF} on your machine. Run setup-ns.sh again: bash .../undo.sh first, then ${SETUP}`);
  assert.match(r.stdout, /10\.66\.0\.1\/24/, `${HOST_IF} has no address 10.66.0.1/24. Check with: ip -br addr show ${HOST_IF}`);
});

test(`daftar-api inside the namespace answers /health on ${NS_IP}:${PORT}`, async (t) => {
  if (why) return t.skip(why);
  const r = await probe(NS_IP, PORT, "/health", 3000);
  writeFact("c6.p3.first_result_name", r.result);
  assert.notEqual(r.result, "refused", `Connection refused on ${NS_IP}:${PORT}: the namespace answered, so nothing listens on that port inside it. Check with: sudo ip netns exec ${NS} ss -ltnp. Then run undo.sh and setup-ns.sh again.`);
  assert.notEqual(r.result, "timeout", `No answer from ${NS_IP}:${PORT} within 3 seconds. A timeout with the right address and port means something drops the packets. Does ping -c 1 ${NS_IP} answer? Then read the rules inside: ${RULES}`);
  assert.equal(r.result, "answered", `GET http://${NS_IP}:${PORT}/health failed with ${r.code}. Is the cable up? ip -br link show ${HOST_IF}`);
  assert.equal(r.status, 200, `GET /health answered ${r.status}, not 200.`);
  writeFact("c6.p3.status_code", r.status);
  writeFact("c6.p3.answer_ms", r.ms);
});

test("firewall.sh no longer drops port 3006", (t) => {
  if (why) return t.skip(why);
  const lines = blockingLines(fs.readFileSync(firewall, "utf8"), PORT);
  assert.equal(lines.length, 0, `firewall.sh still has a rule that drops or rejects port ${PORT}: ${lines.map((l) => l.trim()).join(" | ")}. Removing the live rule fixes it until the next setup; remove the line too, so it does not come back.`);
  assert.match(fs.readFileSync(firewall, "utf8"), /ip netns identify/, "firewall.sh lost its guard, the check that it runs only inside lnx-c6-ns. Put the first if block back.");
});
