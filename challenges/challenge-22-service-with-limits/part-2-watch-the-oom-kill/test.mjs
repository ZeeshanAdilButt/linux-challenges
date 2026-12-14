// Challenge 22, part 2: after a big order, the kernel ends lnx-c22-oven at its MemoryMax, and
// systemd logs the result oom-kill and restarts it. oom-report.sh reads that record.
// The first test reads the script and runs anywhere. The second runs your oom-report.sh, which
// only reads, and checks what it found, so it needs systemd. No test sends a big order.
// Run: node --test challenges/challenge-22-service-with-limits/part-2-watch-the-oom-kill/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readKv } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "oom-report.sh");
const systemd = needs({ systemd: true });

test("oom-report.sh reads NRestarts and counts oom-kill in the journal", () => {
  const text = fs.readFileSync(script, "utf8");
  assert.ok(text.startsWith("#!/usr/bin/env bash\n"), "The first line must be #!/usr/bin/env bash.");
  assert.ok(fs.statSync(script).mode & 0o100, "oom-report.sh is not executable. Fix with: chmod u+x oom-report.sh");
  const syntax = run(`bash -n "${script}"`);
  assert.equal(syntax.code, 0, `bash cannot read the script: ${syntax.stderr.trim()}`);
  const todo = text.split("\n").find((l) => /TODO/.test(l));
  assert.equal(todo, undefined, `oom-report.sh still has a TODO: ${todo?.trim()}`);
  const code = text.split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
  assert.match(code, /nrestarts=.*NRestarts/, "Print nrestarts= from systemctl --user show -p NRestarts.");
  assert.match(code, /oom_lines=.*journalctl --user -u.*grep -c/, "Print oom_lines= by counting the journal lines of the unit that say oom-kill.");
  assert.doesNotMatch(code, /systemctl --user (restart|start|stop)/, "The report only reads. A restart by hand sets NRestarts back to 0.");
});

test("the oven was killed at its limit and systemd restarted it", (t) => {
  if (systemd) return t.skip(systemd);
  const r1 = run(`"${script}"`);
  assert.equal(r1.code, 0, `oom-report.sh failed: ${r1.stderr.trim()}`);
  const r = readKv("p2/report.txt", "oom-report.sh did not save it.");
  assert.equal(r.memory_max, "157286400", `MemoryMax is ${r.memory_max}. Do part 1 first: without a limit the oven grows to 400 MiB and nothing stops it.`);
  assert.ok(Number(r.oom_lines) >= 1, "The journal has no oom-kill line. Run big-order.sh, wait about five seconds, then run this test again.");
  assert.ok(Number(r.nrestarts) >= 1, `NRestarts is ${r.nrestarts}. systemd restarts the oven by itself after the kill; a restart or apply.sh by hand sets it back to 0. Send the order again.`);
  assert.equal(r.active, "active", `The oven is ${r.active}. It should be running again two seconds after the kill.`);
  writeFact("c22.p2.nrestarts_count", Number(r.nrestarts));
  writeFact("c22.p2.oom_lines_count", Number(r.oom_lines));
  writeFact("c22.p2.last_holding_mib", Number(r.last_holding || 0));
});
