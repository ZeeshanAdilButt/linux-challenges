// Challenge 26, the timed round: a service that will not start, then a permissions puzzle.
// The test reads the live service and folder with probe.mjs. It changes nothing and never uses sudo.
// With LNX_REFERENCE=1 it checks the recorded states in reference/ instead: every check must pass on
// state-fixed.json and fail on one of the bad states, so no check passes by itself.
// Needs Linux with systemd as PID 1. Run:
//   node --test challenges/challenge-26-service-and-permissions/part-1-the-round/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const reference = Boolean(process.env.LNX_REFERENCE);
const why = reference ? null : needs({ linux: true, systemd: true });
const load = (name) => JSON.parse(fs.readFileSync(path.join(here, "reference", name), "utf8"));
const TIME_BOX_MIN = 20;
const SERVICE_USER = "lnx-c26-reports";
const octal = (s) => parseInt(s ?? "777", 8);

// Each check returns null when the mission is done, or a sentence that names the next thing to look at.
export const checks = {
  service(s) {
    if (!s.setUp) return "sandbox/c26 does not exist. Run bash setup.sh in this folder first.";
    const v = s.service;
    if (s.extraAccount) return "There is a new account lnx-c26-report. The machine already had the account this service needs: remove the new one (sudo userdel lnx-c26-report) and fix the unit instead.";
    if (v.NeedDaemonReload === "yes") return "You changed the unit file, but systemd still uses its old copy. Run sudo systemctl daemon-reload, then start it again.";
    if (v.ActiveState !== "active") return `lnx-c26-reports.service is ${v.ActiveState} (status ${v.ExecMainStatus}). A status from 200 up is systemd's own: man systemd.exec has the table.`;
    if (v.runsAs === "root") return "The service runs as root. It needs no root power: give User= the account that was made for it.";
    if (v.runsAs !== SERVICE_USER) return `The service runs as ${v.runsAs}, not as ${SERVICE_USER}.`;
    if (v.health !== "ok") return "The service is active but does not answer ok on 127.0.0.1:3126/health.";
    return null;
  },
  teamReads(s) {
    if (!s.setUp) return "sandbox/c26 does not exist. Run bash setup.sh in this folder first.";
    if (!s.inTeam) return "You are not in lnx-c26-team, so the test cannot read the folder as a team member. Run bash undo.sh and setup.sh again.";
    if (s.files.length < 3) return `The folder has ${s.files.length} reports. The two old ones and at least one the service wrote should be there: get the service running first.`;
    const no = s.files.filter((f) => !f.teamCanRead);
    if (no.length) return `A team member cannot read ${no.map((f) => f.name).join(", ")} (mode ${no[0].mode}). Compare it with an old report: ls -l, and sudo -u lnx-c26-ben cat FILE.`;
    return null;
  },
  nextReport(s) {
    if (!s.setUp) return "sandbox/c26 does not exist. Run bash setup.sh in this folder first.";
    const u = s.service.umaskRunning;
    if (u === null) return "The service is not running, so there is no next report to check yet.";
    if ((octal(u) & 0o040) !== 0) return `Every new report will be unreadable to the team again: the running service takes read away from the group. Where does its mode come from? grep Umask /proc/PID/status says ${u}.`;
    if ((octal(u) & 0o004) === 0) return `The running service has umask ${u}, so every new report is readable by everyone. Keep others out.`;
    return null;
  },
  othersOut(s) {
    if (!s.setUp) return "sandbox/c26 does not exist. Run bash setup.sh in this folder first.";
    if (s.folder.group !== "lnx-c26-team" || (octal(s.folder.mode) & 0o2000) === 0) return `The folder is mode ${s.folder.mode}, group ${s.folder.group}: it lost its group or its setgid bit, the s in drwxrws---, so new files may not get the team group.`;
    if ((octal(s.folder.mode) & 0o007) !== 0) return `The folder is mode ${s.folder.mode}: users outside the team may enter it. Take those bits away.`;
    const open = s.files.filter((f) => (octal(f.mode) & 0o004) !== 0);
    if (open.length) return `${open.map((f) => f.name).join(", ")} may be read by every user (mode ${open[0].mode}). Give read to the group only.`;
    return null;
  },
};

let live = null;
async function state() {
  if (!live) {
    const { probe } = await import("./probe.mjs");
    live = probe();
  }
  return live;
}

for (const [mission, label, bad] of [
  ["service", "service: lnx-c26-reports.service is active, runs as lnx-c26-reports and answers ok", "state-broken.json"],
  ["teamReads", "permissions: a team member can read every report, old and new", "state-service-fixed.json"],
  ["nextReport", "permissions: the running service writes reports the team can read and others cannot", "state-service-fixed.json"],
  ["othersOut", "permissions: nobody outside the team can read a report, and the folder is still setgid", "state-careless.json"],
]) {
  test(label, { skip: why ?? false }, async () => {
    if (reference) {
      assert.equal(checks[mission](load("state-fixed.json")), null, `the fixed reference state fails the ${mission} check`);
      assert.notEqual(checks[mission](load(bad)), null, `${bad} passes the ${mission} check, so it proves nothing`);
      return;
    }
    const problem = checks[mission](await state());
    assert.equal(problem, null, problem ?? "");
  });
}

test("the round: every mission done, and the time it took", { skip: why ?? false }, async () => {
  const s = reference ? load("state-fixed.json") : await state();
  const done = Object.keys(checks).filter((m) => checks[m](s) === null).length;
  writeFact("c26.p1.missions_done_count", done);
  if (s.service.umaskRunning) writeFact("c26.p1.service_umask_text", s.service.umaskRunning);
  assert.ok(s.startedAt, "setup.sh did not record a start time. Run it again after bash undo.sh.");
  const minutes = Math.round((s.probedAt - s.startedAt) / 6) / 10;
  writeFact("c26.p1.minutes_taken", minutes);
  assert.equal(done, 4, `${done} of 4 missions done after ${minutes} minutes. The tests above say which are left.`);
  if (minutes > TIME_BOX_MIN) console.log(`# all four done, in ${minutes} minutes: over the ${TIME_BOX_MIN}-minute time box (TIMED.md says how that is scored)`);
});
