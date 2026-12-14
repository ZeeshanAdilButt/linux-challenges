// Challenge 10, part 3: you read the default target, changed it once, set it back, and
// boot-report.sh prints three facts about this boot that match what systemd says.
// The test reads the two files you saved in sandbox/c10, asks systemctl and systemd-analyze,
// and runs your boot-report.sh. A changed default acts only at the next boot, and this part
// sets it back before any boot, so no restart is needed or checked. It never calls sudo.
// Needs systemd: WSL2 with systemd on, or a virtual machine. It skips everywhere else.
// Run: node --test challenges/challenge-10-settings-that-survive-a-reboot/part-3-the-default-target/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, needs, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { boxFile } from "../c10.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "boot-report.sh");
const why = needs({ systemd: true });
const TARGET = /^[a-z0-9@._-]+\.target$/;

const getDefault = () => run("systemctl get-default").stdout.trim();
const manager = (name) => run(`systemctl show -p ${name} --value`).stdout.trim();

test("you saved the default target before you changed it", (t) => {
  if (why) return t.skip(why);
  const before = boxFile("default-before.txt");
  assert.ok(before !== null, "There is no sandbox/c10/default-before.txt. Save it first: systemctl get-default | tee sandbox/c10/default-before.txt (README, step 2).");
  assert.match(before, TARGET, `sandbox/c10/default-before.txt holds ${before}, not one target name such as multi-user.target.`);
});

test("you changed it once, to the other of multi-user.target and graphical.target", (t) => {
  if (why) return t.skip(why);
  const before = boxFile("default-before.txt") ?? "";
  const changed = boxFile("default-changed.txt");
  assert.ok(changed !== null, "There is no sandbox/c10/default-changed.txt. After set-default, save it: systemctl get-default | tee sandbox/c10/default-changed.txt (README, step 4).");
  assert.ok(["multi-user.target", "graphical.target"].includes(changed),
    `sandbox/c10/default-changed.txt holds ${changed}. Change the default only to multi-user.target or graphical.target; a target such as rescue.target would leave the next boot without a network.`);
  assert.notEqual(changed, before, `You saved ${changed} before and after the change, so nothing changed. Set the other one (README, step 3).`);
});

test("the default target is back to what it was", (t) => {
  if (why) return t.skip(why);
  const before = boxFile("default-before.txt") ?? "";
  const now = getDefault();
  assert.equal(now, before,
    `systemctl get-default says ${now}, but you started from ${before || "(nothing saved)"}. Set it back: sudo systemctl set-default ${before || "multi-user.target"} (README, step 6).`);
  writeFact("c10.p3.default_target_text", now);
});

test("boot-report.sh prints the default target, the userspace time and the slowest unit", (t) => {
  if (why) return t.skip(why);
  const finish = Number(manager("FinishTimestampMonotonic"));
  if (!finish) return t.skip("this boot has not finished yet (FinishTimestampMonotonic=0); wait, check systemctl list-jobs, and run the test again");
  const r = run(`bash "${script}"`);
  assert.equal(r.code, 0, `boot-report.sh exited ${r.code}: ${r.stderr.trim()}`);
  const lines = r.stdout.trim().split("\n");
  assert.equal(lines.length, 3, `boot-report.sh printed ${lines.length} lines; it should print 3. It printed:\n${r.stdout}`);
  const got = Object.fromEntries(lines.map((l) => [l.split("=")[0], l.slice(l.indexOf("=") + 1)]));

  const want = getDefault();
  assert.equal(got.default_target, want,
    `default_target is ${got.default_target}, but systemctl get-default says ${want}. default.target is a link: cat follows it and prints the unit file, and on some machines the link is in /usr/lib, not /etc. Use systemctl get-default.`);

  const ms = Math.floor((finish - Number(manager("UserspaceTimestampMonotonic"))) / 1000);
  assert.equal(Number(got.userspace_ms), ms,
    `userspace_ms is ${got.userspace_ms}; systemd says ${ms}. Subtract UserspaceTimestampMonotonic from FinishTimestampMonotonic (systemctl show -p NAME --value), then divide by 1000. Compare with the (userspace) part of systemd-analyze.`);

  const top = run("systemd-analyze blame --no-pager").stdout.trim().split("\n")[0].trim().split(/\s+/).pop();
  assert.equal(got.slowest_unit, top,
    `slowest_unit is ${got.slowest_unit}, but the first line of systemd-analyze blame names ${top}. blame lists the slowest first, so take the first line, not the last.`);

  writeFact("c10.p3.userspace_ms", ms);
  writeFact("c10.p3.slowest_unit_text", top);
});
