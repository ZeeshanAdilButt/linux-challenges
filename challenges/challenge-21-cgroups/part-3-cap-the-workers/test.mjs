// Challenge 21, part 3: cap-workers.sh writes 20 into pids.max of lnx-c21-report and runs the
// oven workers inside it, so the kernel refuses some starts with EAGAIN and counts them.
// The first test reads the script and runs anywhere. The second reads what your own run of
// ./cap-workers.sh saved in sandbox/c21/p3/workers.txt, so it needs Linux. No test calls sudo.
// Run: node --test challenges/challenge-21-cgroups/part-3-cap-the-workers/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readKv, checkScript } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "cap-workers.sh");
const linux = needs({ linux: true });

test("cap-workers.sh writes 20 into pids.max and moves the workers into the group", () => {
  const code = checkScript(script);
  assert.match(code, /^max=20\b/m, "Keep max=20: the group may have 20 processes and threads.");
  assert.match(code, /\$max"? \| sudo tee "?\$group\/pids\.max/, "Write the limit into pids.max of the group: echo \"$max\" | sudo tee \"$group/pids.max\"");
  assert.match(code, /\$pid"? \| sudo tee "?\$group\/cgroup\.procs/, "Move the workers into the group by their PID, through cgroup.procs.");
});

test("the kernel refused workers at 20 processes and counted it in pids.events", (t) => {
  if (linux) return t.skip(linux);
  const w = readKv("p3/workers.txt", "Run ./cap-workers.sh in the part folder first; it saves this file.");
  assert.equal(w.workers_cgroup, "/lnx-c21-report", `The workers ran in ${w.workers_cgroup || "(unknown)"}, not /lnx-c21-report.`);
  assert.equal(w.pids_max, "20", `pids.max reads ${w.pids_max}. Write 20 into it.`);
  assert.ok(Number(w.refused) >= 1, `No worker was refused (started=${w.started}). With pids.max at 20 and 40 tries, some starts must fail with EAGAIN.`);
  assert.ok(Number(w.pids_events_max) >= 1, `pids.events says max ${w.pids_events_max}. It counts refused starts and must be 1 or more.`);
  assert.equal(w.exit_code, "0", `oven-workers ended with ${w.exit_code}. A process limit refuses new starts; it does not kill. Read sandbox/c21/p3/workers.log.`);
  writeFact("c21.p3.started_count", Number(w.started));
  writeFact("c21.p3.refused_count", Number(w.refused));
});
