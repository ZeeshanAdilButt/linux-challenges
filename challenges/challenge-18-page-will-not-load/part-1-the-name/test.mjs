// Challenge 18, part 1: the name. The office desk's hosts file must send shop.lnx-c18.test to the
// shop server's end of the cable, 10.18.0.2, with one line only. Both tests read your hosts file
// with lookup.mjs, the way ask.sh does, so they run on any machine, macOS included.
// Run: node --test challenges/challenge-18-page-will-not-load/part-1-the-name/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const hosts = pick(here, "hosts");
const lookup = path.join(here, "..", "lookup.mjs");
const NAME = "shop.lnx-c18.test";
const SHOP_IP = "10.18.0.2";

/** The lines of a hosts file that name NAME, comments left out. */
function linesFor(text, name) {
  return text.split("\n")
    .map((l) => l.replace(/\r$/, "").replace(/#.*/, "").trim())
    .filter((l) => l.split(/\s+/).slice(1).map((w) => w.toLowerCase()).includes(name));
}

test(`hosts names ${NAME} on exactly one line`, () => {
  const lines = linesFor(fs.readFileSync(hosts, "utf8"), NAME);
  assert.notEqual(lines.length, 0, `No line in hosts names ${NAME}, so the name points nowhere. Write one line: ADDRESS ${NAME}.`);
  assert.equal(lines.length, 1, `${lines.length} lines in hosts name ${NAME}: ${lines.join(" | ")}. The first one wins, as in /etc/hosts. Change the old line instead of adding a new one.`);
});

test(`${NAME} points at the shop server, ${SHOP_IP}`, () => {
  const r = run(`node "${lookup}" ${NAME} "${hosts}"`);
  assert.equal(r.code, 0, `lookup.mjs did not find ${NAME} in hosts: ${r.stderr.trim() || "exit " + r.code}.`);
  const address = r.stdout.trim().split(/\s+/)[0];
  writeFact("c18.p1.address_name", address);
  assert.notEqual(address, "192.0.2.10", `${NAME} still points at 192.0.2.10, a documentation address (RFC 5737) where nothing answers, so every request times out. The shop server's end of the cable has another address: sudo ip netns exec lnx-c18-web ip -br addr`);
  assert.ok(!/^127\./.test(address), `${NAME} points at ${address}, your own machine. The shop runs on the other end of the cable.`);
  assert.equal(address, SHOP_IP, `${NAME} points at ${address}. setup.sh gives the shop server ${SHOP_IP}; check with: sudo ip netns exec lnx-c18-web ip -br addr`);
});
