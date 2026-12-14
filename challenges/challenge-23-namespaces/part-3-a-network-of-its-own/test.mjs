// Challenge 23, part 3: net.sh makes the network namespace lnx-c23-ns, joins it to your machine
// with a veth pair, gives 10.123.0.1/24 and 10.123.0.2/24 to the two ends, and a ping crosses.
// The first test reads the script and runs anywhere. The second reads what your own run of
// ./net.sh saved in sandbox/c23/p3/net.txt, so it needs Linux. No test calls sudo.
// Run: node --test challenges/challenge-23-namespaces/part-3-a-network-of-its-own/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readKv, checkScript } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "net.sh");
const linux = needs({ linux: true });

test("net.sh makes a veth pair and moves one end into lnx-c23-ns", () => {
  const code = checkScript(script);
  assert.match(code, /^ns=lnx-c23-ns$/m, "Keep ns=lnx-c23-ns, so cleanup.sh 23 can find it.");
  assert.match(code, /ip link add "?\$host_if"? type veth peer name "?\$box_if/, "Make the pair with: sudo ip link add \"$host_if\" type veth peer name \"$box_if\"");
  assert.match(code, /ip link set "?\$box_if"? netns "?\$ns/, "Move the inside end with: sudo ip link set \"$box_if\" netns \"$ns\"");
  assert.match(code, /10\.123\.0\.1\/24/, "Give the outside end 10.123.0.1/24.");
  assert.match(code, /10\.123\.0\.2\/24/, "Give the inside end 10.123.0.2/24.");
});

test("lnx-c23-ns has lo and lnx-c23-box, both ends have their address, and the ping crosses", (t) => {
  if (linux) return t.skip(linux);
  const n = readKv("p3/net.txt", "Run ./net.sh in the part folder first; it saves this file.");
  assert.equal(n.ifaces_inside, "lnx-c23-box lo", `Inside lnx-c23-ns the interfaces are: ${n.ifaces_inside || "(none)"}. There should be lo and lnx-c23-box.`);
  assert.equal(n.addr_inside, "10.123.0.2/24", `The inside end has ${n.addr_inside || "no address"}.`);
  assert.equal(n.addr_host, "10.123.0.1/24", `The outside end has ${n.addr_host || "no address"}.`);
  const received = Number(n.ping?.match(/(\d+) received/)?.[1] ?? 0);
  assert.ok(received >= 1, `The ping says: ${n.ping || "(nothing)"}. Check that both ends are up: a veth end is UP only when its peer is up too.`);
  writeFact("c23.p3.received_count", received);
});
