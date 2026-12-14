// Challenge 22, part 3: limits.conf holds lnx-c22-oven to 150 MiB, half of one CPU and 20 tasks,
// and on its next start the oven's helpers are refused at the task limit.
// The first test reads the file and runs anywhere. The second asks your user systemd and reads
// the oven's journal, after apply.sh, so it needs systemd. No test changes the service.
// Run: node --test challenges/challenge-22-service-with-limits/part-3-cpu-and-tasks/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readDropIn, expectSetting, show, journal } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = pick(here, "limits.conf");
const systemd = needs({ systemd: true });

test("limits.conf keeps MemoryMax and adds CPUQuota=50% and TasksMax=20 under [Service]", () => {
  const settings = readDropIn(file);
  expectSetting(settings, "MemoryMax", ["150M", "157286400"], "Keep the memory limit from part 1.");
  expectSetting(settings, "CPUQuota", ["50%"], "CPUQuota is a percentage of one CPU, with a percent sign: 50% is half of one. Without the sign systemd ignores the line.");
  expectSetting(settings, "TasksMax", ["20"], "Hold the oven to 20 tasks: TasksMax=20.");
});

test("systemd uses all three limits, and the oven's helpers were refused at 20 tasks", (t) => {
  if (systemd) return t.skip(systemd);
  assert.equal(show("MemoryMax"), "157286400", "MemoryMax is not 150 MiB any more. Keep the line, then run apply.sh.");
  const cpu = show("CPUQuotaPerSecUSec");
  assert.equal(cpu, "500ms", `CPUQuotaPerSecUSec is ${cpu || "(nothing)"}. 50% of one CPU is 500ms in every second. Run apply.sh with your limits.conf.`);
  const tasks = show("TasksMax");
  assert.equal(tasks, "20", `TasksMax is ${tasks || "(nothing)"}. Run apply.sh with your limits.conf.`);
  const starts = journal().split("\n").filter((l) => /helpers started/.test(l));
  const last = starts.at(-1) ?? "";
  const refused = Number(last.match(/(\d+) refused/)?.[1] ?? 0);
  assert.ok(refused >= 1, `The last start says: ${last || "(no start line)"}. The oven starts its helpers only when it starts, so run apply.sh, which restarts it, after you set TasksMax.`);
  writeFact("c22.p3.cpu_quota_ms", 500);
  writeFact("c22.p3.tasks_max_count", Number(tasks));
  writeFact("c22.p3.refused_count", refused);
});
