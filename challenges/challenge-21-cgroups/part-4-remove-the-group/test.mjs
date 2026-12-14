// Challenge 21, part 4: remove-group.sh removes lnx-c21-report with rmdir, only when its
// cgroup.procs is empty, and never stops a process to get there.
// The first test reads the script and runs anywhere. The second reads what your own run of
// ./remove-group.sh saved, and looks for the folder, so it needs Linux. No test calls sudo.
// Run: node --test challenges/challenge-21-cgroups/part-4-remove-the-group/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readKv, checkScript } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "remove-group.sh");
const linux = needs({ linux: true });

test("remove-group.sh checks cgroup.procs, removes with rmdir and stops nothing", () => {
  const code = checkScript(script);
  assert.doesNotMatch(code, /\brm\s+-[a-zA-Z]*r/, "A cgroup is not removed with rm -r: its files belong to the kernel, so rm says Operation not permitted. Use rmdir.");
  assert.match(code, /sudo rmdir "?\$group/, "Remove the empty group with sudo rmdir \"$group\".");
  assert.match(code, /cgroup\.procs/, "Read cgroup.procs first: rmdir fails with Device or resource busy while a process is inside.");
  assert.doesNotMatch(code, /\bkill\b/, "The script must not stop processes. Name them and stop, so you decide.");
});

test("lnx-c21-report is gone", (t) => {
  if (linux) return t.skip(linux);
  const r = readKv("p4/removed.txt", "Run ./remove-group.sh in the part folder first; it saves this file.");
  assert.equal(r.group_exists, "no", "removed.txt says the group still exists. Read what remove-group.sh printed: a process is probably still inside.");
  assert.ok(!fs.existsSync("/sys/fs/cgroup/lnx-c21-report"), "/sys/fs/cgroup/lnx-c21-report exists again. Did you run part 1 after part 4? Run ./remove-group.sh once more.");
  writeFact("c21.p4.group_exists_flag", 0);
});
