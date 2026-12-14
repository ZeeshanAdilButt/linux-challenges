// Challenge 17: a cron job and a systemd user timer that never ran.
// The first three tests read and run your edited files in this folder, and run everywhere.
// The others check your live crontab, the logs cron wrote and your user timer, so they need
// Linux with systemd (WSL2 with systemd on, or a VM). The test never changes your crontab or units.
// Run: node --test challenges/challenge-17-job-that-never-ran/part-1-two-jobs-that-never-ran/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick, needs, sandbox, removeInSandbox } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const box = path.join(ROOT, "sandbox", "c17");
const why = needs({ systemd: true });
const SETUP = `bash ${path.relative(process.cwd(), path.join(here, "setup.sh"))}`;
const cronLine = () => fs.readFileSync(pick(here, "crontab-line.txt"), "utf8").split("\n").find((l) => l.trim()) ?? "";
const timerText = () => fs.readFileSync(pick(here, "lnx-c17-report.timer"), "utf8");
const user = (args) => run(`systemctl --user ${args}`).stdout.trim();

test("crontab-line.txt: cron gets the whole command, every minute", () => {
  const line = cronLine();
  assert.match(line, /^\*\s+\*\s+\*\s+\*\s+\*\s+@BOX@\/report\.sh\b/, "The line no longer starts with five stars and @BOX@/report.sh. Keep the schedule and the script; fix only what cron does to the command.");
  assert.doesNotMatch(line, /(^|[^\\])%/, "The line has a % with no backslash. crontab(5): cron turns it into a new line, so the shell gets half a command. Write \\% or move the date into the script.");
});

test("report.sh finds lnx-c17-count with only the system folders in PATH", () => {
  const dir = path.join(sandbox(17), "check");
  removeInSandbox(dir);
  fs.mkdirSync(path.join(dir, "bin"), { recursive: true });
  fs.writeFileSync(path.join(dir, "orders.txt"), "bread\ncake\nbread\n");
  fs.writeFileSync(path.join(dir, "bin", "lnx-c17-count"), `#!/usr/bin/env bash\nwc -l < "${dir}/orders.txt" | tr -d " "\n`, { mode: 0o755 });
  fs.copyFileSync(pick(here, "report.sh"), path.join(dir, "report.sh"));
  const r = run(`env -i HOME="${os.homedir()}" PATH=/usr/bin:/bin /bin/bash "${dir}/report.sh"`);
  assert.doesNotMatch(r.stderr, /not found/, `With PATH=/usr/bin:/bin, report.sh says: ${r.stderr.trim()}. cron does not read your shell's startup files, so a tool in ~/.local/bin, an nvm node or a variable set only in your shell is missing; call the tool by its full path, for example from the folder of the script.`);
  assert.match(r.stdout, /^orders today: 3$/m, `report.sh printed ${JSON.stringify(r.stdout.trim())}, not orders today: 3. Change only how it finds lnx-c17-count.`);
});

test("lnx-c17-report.timer: a time that comes every night, and an [Install] section", () => {
  const text = timerText();
  const cal = (text.match(/^OnCalendar=(.*)$/m) ?? [])[1] ?? "";
  assert.ok(cal, "The timer has no OnCalendar= line. It says when the timer fires.");
  assert.doesNotMatch(cal, /^\d{4}-\d{2}-\d{2}/, `OnCalendar=${cal} is one fixed date. A date in the past never comes again. Use a repeating form such as *-*-* 02:30:00, and test it with systemd-analyze calendar.`);
  assert.match(text, /^\[Install\][\s\S]*^WantedBy=timers\.target/m, "The timer needs [Install] with WantedBy=timers.target, or enable cannot link it for the next boot.");
});

test("your crontab has the fixed line, and cron has run it", (t) => {
  if (why) return t.skip(why);
  const tab = run("crontab -l").stdout;
  const line = tab.split("\n").find((l) => l.includes(`${box}/report.sh`)) ?? "";
  assert.ok(line, `Your crontab has no line for ${box}/report.sh. Install it with: ${SETUP}`);
  assert.doesNotMatch(line, /(^|[^\\])%/, `The installed line still has a bare %: ${line}. Fix crontab-line.txt, then run ${SETUP} again.`);
  const logs = fs.existsSync(box) ? fs.readdirSync(box).filter((f) => /^report-.*\.log$/.test(f)) : [];
  assert.ok(logs.length, `cron has not written a report log in sandbox/c17 yet. Is cron running (systemctl status cron)? Wait for the next minute.`);
  const newest = logs.map((f) => path.join(box, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
  const text = fs.readFileSync(newest, "utf8");
  assert.match(text, /^orders today: 3$/m, `The newest log, ${path.basename(newest)}, says: ${text.trim() || "(nothing)"}. If it says not found, fix report.sh, run ${SETUP} again and wait a minute.`);
  writeFact("c17.p1.cron_logs_count", logs.length);
});

test("lnx-c17-report.timer is enabled, active, and has a next run", (t) => {
  if (why) return t.skip(why);
  assert.equal(user("show -p LoadState --value lnx-c17-report.timer"), "loaded", `The user timer is not installed. Run ${SETUP}`);
  assert.equal(user("show -p NeedDaemonReload --value lnx-c17-report.timer"), "no", "The timer file changed after systemd read it. Run: systemctl --user daemon-reload");
  const enabled = run("systemctl --user is-enabled lnx-c17-report.timer").stdout.trim();
  assert.equal(enabled, "enabled", `systemctl --user is-enabled says ${enabled}. Enable and start the timer, not the service: systemctl --user enable --now lnx-c17-report.timer`);
  assert.equal(run("systemctl --user is-active lnx-c17-report.timer").stdout.trim(), "active", "The timer is not active. Start it: systemctl --user start lnx-c17-report.timer");
  const next = user("show -p NextElapseUSecRealtime --value lnx-c17-report.timer");
  assert.ok(next && next !== "n/a", "The timer has no next run. Check OnCalendar with systemd-analyze calendar, then daemon-reload.");
  writeFact("c17.p1.next_elapse_text", next);
});

test("the service the timer starts has run once through systemd", (t) => {
  if (why) return t.skip(why);
  const started = user("show -p ExecMainStartTimestamp --value lnx-c17-report.service");
  assert.ok(started && started !== "n/a", "systemd has never run lnx-c17-report.service. Prove it works now: systemctl --user start lnx-c17-report.service");
  assert.equal(user("show -p Result --value lnx-c17-report.service"), "success", "The last run of lnx-c17-report.service failed. Read it: journalctl --user -u lnx-c17-report.service -n 5");
  const log = path.join(box, "timer.log");
  const text = fs.existsSync(log) ? fs.readFileSync(log, "utf8") : "";
  assert.match(text, /^orders today: 3$/m, `sandbox/c17/timer.log does not say orders today: 3 (it says ${JSON.stringify(text.trim().split("\n").at(-1) ?? "")}). Run ${SETUP} again after you fix report.sh.`);
});
