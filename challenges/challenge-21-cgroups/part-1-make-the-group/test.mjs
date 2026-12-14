// Challenge 21, part 1: make-group.sh makes the cgroup lnx-c21-report with memory.max at
// 100 MiB (104857600 bytes) and memory.swap.max at 0.
// The first test reads the script and runs anywhere. The second reads what your own run of
// ./make-group.sh saved in sandbox/c21/p1/group.txt, so it needs Linux. No test calls sudo.
// Run: node --test challenges/challenge-21-cgroups/part-1-make-the-group/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readKv, checkScript } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "make-group.sh");
const linux = needs({ linux: true });
const MiB100 = 100 * 1024 * 1024;

test("make-group.sh makes lnx-c21-report and writes 100 MiB and no swap", () => {
  const code = checkScript(script);
  assert.match(code, /\/sys\/fs\/cgroup\/lnx-c21-report/, "The group must be /sys/fs/cgroup/lnx-c21-report, so cleanup.sh 21 can find it.");
  assert.match(code, /sudo mkdir/, "A cgroup is a folder: make it with sudo mkdir.");
  const limit = code.match(/^limit=(\S+)/m)?.[1] ?? "(missing)";
  const ok = limit === String(MiB100) || limit === "100M" || /^\$\(\(\s*100\s*\*\s*1024\s*\*\s*1024\s*\)\)$/.test(limit);
  assert.ok(ok, `limit=${limit} is not 100 MiB. A MiB is 1024 x 1024 bytes, so 100 MiB is ${MiB100}; 100000000 is 100 million bytes.`);
  assert.match(code, /memory\.max/, "Write the limit into memory.max of the group.");
  assert.match(code, /echo 0 \| sudo tee "?\$group\/memory\.swap\.max/, "Write 0 into memory.swap.max, so the job cannot move memory to swap to stay under the limit.");
});

test("the kernel stored 100 MiB and no swap for lnx-c21-report", (t) => {
  if (linux) return t.skip(linux);
  const g = readKv("p1/group.txt", "Run ./make-group.sh in the part folder first; it saves this file.");
  assert.equal(g.memory_max, String(MiB100), `memory.max reads ${g.memory_max}. Fix limit= and run ./make-group.sh again; the kernel rounds 100000000 down to 99999744.`);
  assert.ok(g.memory_swap_max === "0" || g.memory_swap_max === "none", `memory.swap.max reads ${g.memory_swap_max}. Write 0 into it.`);
  writeFact("c21.p1.memory_max_bytes", Number(g.memory_max));
});
