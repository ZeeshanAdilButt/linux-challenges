// Challenge 21, part 2: run-job.sh moves the report job into lnx-c21-report by its PID, and
// the kernel ends it at the 100 MiB limit: exit code 137 and one more oom_kill in memory.events.
// The first test reads the script and runs anywhere. The second reads what your own run of
// ./run-job.sh saved in sandbox/c21/p2/run.txt, so it needs Linux. No test calls sudo.
// Run: node --test challenges/challenge-21-cgroups/part-2-run-the-job/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readKv, checkScript } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "run-job.sh");
const linux = needs({ linux: true });

test("run-job.sh moves the job into the group by its PID and reads memory.events", () => {
  const code = checkScript(script);
  assert.match(code, /lnx-c21-hog\.mjs/, "Start the job lnx-c21-hog.mjs; do not write a job of your own.");
  assert.match(code, /\$pid"? \| sudo tee "?\$group\/cgroup\.procs/, "Move the job by writing its PID into cgroup.procs of the group: echo \"$pid\" | sudo tee \"$group/cgroup.procs\"");
  assert.match(code, /memory\.events/, "Read memory.events of the group before and after the run.");
});

test("the kernel ended the job at the limit, inside lnx-c21-report", (t) => {
  if (linux) return t.skip(linux);
  const r = readKv("p2/run.txt", "Run ./run-job.sh in the part folder first; it saves this file.");
  assert.equal(r.hog_cgroup, "/lnx-c21-report", `The job ran in the cgroup ${r.hog_cgroup || "(unknown)"}, not /lnx-c21-report. Move it by its PID before it starts to grow.`);
  assert.equal(r.finished_alone, "no", "The job reached 300 MiB and stopped by itself, so the limit never bit. Check memory.max with part 1.");
  assert.equal(r.exit_code, "137", `The job ended with exit code ${r.exit_code}. 137 is 128 plus 9, SIGKILL from the OOM killer.`);
  assert.equal(r.memory_max, String(100 * 1024 * 1024), `memory.max is ${r.memory_max} now. Run part 1 again.`);
  assert.ok(Number(r.oom_kill_after) > Number(r.oom_kill_before), `oom_kill went from ${r.oom_kill_before} to ${r.oom_kill_after}. It must go up by one for this run.`);
  writeFact("c21.p2.exit_code_number", Number(r.exit_code));
  writeFact("c21.p2.last_mib", Number(r.last_mib || 0));
  writeFact("c21.p2.oom_kill_count", Number(r.oom_kill_after));
});
