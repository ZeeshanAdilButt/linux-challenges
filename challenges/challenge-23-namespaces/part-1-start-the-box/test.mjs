// Challenge 23, part 1: start-box.sh starts box-init.sh as PID 1 of a new PID namespace, with
// its own /proc and the hostname lnx-c23-box, and your machine keeps its own name.
// The first test reads the script and runs anywhere. The second reads what your own run of
// ./start-box.sh saved in sandbox/c23/p1/start.txt, so it needs Linux. No test calls sudo.
// Run: node --test challenges/challenge-23-namespaces/part-1-start-the-box/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readKv, checkScript } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "start-box.sh");
const linux = needs({ linux: true });

test("start-box.sh asks unshare for a PID namespace with --fork, a fresh /proc and a UTS namespace", () => {
  const code = checkScript(script);
  const line = code.split("\n").find((l) => /^flags=\(/.test(l)) ?? "";
  const flags = (line.match(/^flags=\(([^)]*)\)/)?.[1] ?? "").split(/\s+/).filter(Boolean);
  for (const want of ["--pid", "--fork", "--mount-proc", "--uts"]) {
    assert.ok(flags.includes(want), `The flags line has no ${want}. It is: ${line.trim() || "(missing)"}. Chapter 15.2 shows each flag; unshare --help lists them.`);
  }
});

test("the box is PID 1 in its own PID, UTS and mount namespaces, and shares your network", (t) => {
  if (linux) return t.skip(linux);
  const s = readKv("p1/start.txt", "Run ./start-box.sh in the part folder first; it saves this file.");
  assert.equal(s.nspid, "1", `Inside its namespace the box has PID ${s.nspid}. It must be 1: use --pid with --fork.`);
  assert.equal(s.box_hostname, "lnx-c23-box", `The box's hostname is ${s.box_hostname}.`);
  assert.notEqual(s.host_hostname, "lnx-c23-box", "Your machine is called lnx-c23-box. Set your own name back with sudo hostname NAME, and keep --uts in the flags.");
  for (const t2 of ["pid", "uts", "mnt"]) {
    assert.notEqual(s[`box_${t2}_ns`], s[`host_${t2}_ns`], `The box shares your ${t2} namespace (${s[`host_${t2}_ns`]}). Its flag is missing.`);
  }
  assert.equal(s.box_net_ns, s.host_net_ns, "The box has a network namespace of its own, but no flag asked for one. Part 3 makes a network namespace on purpose.");
  writeFact("c23.p1.nspid_number", Number(s.nspid));
});
