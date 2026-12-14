// Challenge 8, part 3: the box gets a network of its own. A network namespace, lnx-c8-ns,
// holds the box end of a veth pair (lnx-c8-box, 10.88.0.2/24); your machine keeps the other
// end (lnx-c8-host, 10.88.0.1/24); and a ping crosses the pair both ways.
// The first test reads the script and runs anywhere. The others read what your own run of
// ./mini-container.sh saved in sandbox/c8/p3, so they need Linux. No test calls sudo.
// Run: node --test challenges/challenge-8-mini-container/part-3-network/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "mini-container.sh");
const out = path.join(ROOT, "sandbox", "c8", "p3");
const linux = needs({ linux: true });

/** Read a key=value file that probe.sh wrote. */
function readProbe(name) {
  const f = path.join(out, name);
  assert.ok(fs.existsSync(f), `There is no sandbox/c8/p3/${name}. Run ./mini-container.sh in the part folder first; it saves this file.`);
  const values = {};
  for (const line of fs.readFileSync(f, "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0) values[line.slice(0, i)] = line.slice(i + 1).trim();
  }
  assert.ok(values.hostname, `sandbox/c8/p3/${name} is empty, so the last run stopped before probe.sh ran. Run ./mini-container.sh again and read the first error it prints.`);
  return values;
}

/** The numbers in a ping summary line, from iputils on Ubuntu or BusyBox in Alpine. */
function pingCounts(line) {
  const m = /(\d+) packets transmitted, (\d+) (?:packets )?received/.exec(line ?? "");
  return m ? { sent: Number(m[1]), received: Number(m[2]) } : null;
}

test("mini-container.sh has no TODO left, and builds the veth pair with the course's names", () => {
  const text = fs.readFileSync(script, "utf8");
  assert.ok(fs.statSync(script).mode & 0o100, "mini-container.sh is not executable. Fix with: chmod u+x mini-container.sh");
  const syntax = run(`bash -n "${script}"`);
  assert.equal(syntax.code, 0, `bash cannot read the script: ${syntax.stderr.trim()}`);
  const todo = text.split("\n").filter((l) => /TODO/.test(l));
  assert.equal(todo.length, 0, `mini-container.sh still has a TODO: ${todo[0]?.trim()}`);
  assert.match(text, /ip link add "\$host_end" type veth peer name "\$box_end"/, "Make the pair with: sudo ip link add \"$host_end\" type veth peer name \"$box_end\"");
  assert.match(text, /ip link set "\$box_end" netns "\$ns"/, "Move the box end into the namespace with: sudo ip link set \"$box_end\" netns \"$ns\"");
  assert.match(text, /10\.88\.0\.1\/24/, "Give your end, lnx-c8-host, the address 10.88.0.1/24.");
  assert.match(text, /10\.88\.0\.2\/24/, "Give the box end, lnx-c8-box, the address 10.88.0.2/24.");
});

test("the box has a network namespace of its own, with only lo and lnx-c8-box in it", (t) => {
  if (linux) return t.skip(linux);
  const box = readProbe("box.txt");
  const host = readProbe("host.txt");
  assert.notEqual(box.net_ns, host.net_ns, `The box and your machine share ${box.net_ns}. The box must start through nsenter --net=/run/netns/lnx-c8-ns.`);
  const ifaces = (box.ifaces ?? "").split(/\s+/).filter(Boolean).sort();
  assert.deepEqual(ifaces, ["lnx-c8-box", "lo"], `The box sees these network devices: ${ifaces.join(", ") || "(none)"}. It should see only lo and lnx-c8-box. Move the box end into lnx-c8-ns with ip link set.`);
  writeFact("c8.p3.box_ifaces_count", ifaces.length);
});

test("the box end has the address 10.88.0.2/24", (t) => {
  if (linux) return t.skip(linux);
  const box = readProbe("box.txt");
  const addrs = (box.addrs ?? "").split(/\s+/).filter(Boolean);
  assert.ok(addrs.includes("10.88.0.2/24"), `Inside the box the addresses are: ${addrs.join(", ") || "(none)"}. Add 10.88.0.2/24 to lnx-c8-box with sudo ip netns exec lnx-c8-ns ip addr replace, and switch it up.`);
});

test("a ping crosses the veth pair both ways", (t) => {
  if (linux) return t.skip(linux);
  const box = readProbe("box.txt");
  const inside = pingCounts(box.ping_host);
  assert.ok(inside && inside.received > 0, `From the box, ping 10.88.0.1 gave: ${box.ping_host || "(nothing)"}. Check that both ends are up: ip link show lnx-c8-host, and sudo ip netns exec lnx-c8-ns ip link show.`);
  const f = path.join(out, "host-ping.txt");
  assert.ok(fs.existsSync(f), "There is no sandbox/c8/p3/host-ping.txt. The script pings the box after the box ends; run it again.");
  const line = fs.readFileSync(f, "utf8").split("\n").find((l) => /packets transmitted/.test(l));
  const outside = pingCounts(line);
  assert.ok(outside && outside.received > 0, `From your machine, ping 10.88.0.2 gave: ${line ?? "(nothing)"}. Check that lnx-c8-host has 10.88.0.1/24: ip addr show lnx-c8-host.`);
  writeFact("c8.p3.box_ping_received_count", inside.received);
  writeFact("c8.p3.host_ping_loss_percent", Math.round(100 * (1 - outside.received / outside.sent)));
});

test("the box is still Alpine, PID 1 and limited to 64 MiB", (t) => {
  if (linux) return t.skip(linux);
  const box = readProbe("box.txt");
  assert.equal(box.os, "alpine 3.24.4", `Inside the box /etc/os-release says ${box.os}. Keep the part 2 root.`);
  assert.equal(box.pid, "1", `probe.sh had PID ${box.pid} inside. Keep the part 1 flags.`);
  assert.equal(box.memory_max, String(64 * 1024 * 1024), `memory.max inside reads ${box.memory_max}. Keep the part 2 cgroup.`);
});
