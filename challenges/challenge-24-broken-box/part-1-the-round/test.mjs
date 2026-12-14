// Challenge 24, the timed round: four faults on the notes box, one test each, then the time.
// The test reads the live box with probe.mjs (and posts one test note). It changes nothing else.
// With LNX_REFERENCE=1 it checks the recorded states in reference/ instead: every check must pass
// on state-fixed.json and fail on state-broken.json, so a check cannot pass by itself.
// Needs Linux with systemd for the live box. Run:
//   node --test challenges/challenge-24-broken-box/part-1-the-round/test.mjs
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
const TIME_BOX_MIN = 30;

let live = null;
async function state() {
  if (!live) {
    const { probe } = await import("./probe.mjs");
    live = probe();
  }
  return live;
}

// Each check returns null when the fault is fixed, or a sentence that names the next thing to look at.
export const checks = {
  disk(s) {
    if (!s.setUp) return "sandbox/c24 does not exist. Run bash setup.sh in this folder first.";
    if (s.disk.fstabLines === 0) return "No line in /etc/fstab mounts sandbox/c24/data any more. Put back the line in the lnx-c24 block, or run bash undo.sh and setup.sh again.";
    if (s.disk.fstabLines > 1) return `/etc/fstab names sandbox/c24/data on ${s.disk.fstabLines} lines. Correct the old line and remove the extra one, so one line says how the disk is mounted.`;
    if (!s.disk.mounted) return "The notes disk is not mounted on sandbox/c24/data, so the app sees an empty folder. Ask the machine what it thinks of /etc/fstab: sudo findmnt --verify, and read the line for that folder.";
    if (s.disk.fstabType !== "ext4") return `The disk is mounted, but its /etc/fstab line still says ${s.disk.fstabType}, so mounting it by its folder would fail again. Fix that word in the line.`;
    if (!s.notes.firstThreeIntact) return "The disk is mounted, but the three old notes on it are gone or changed. They existed nowhere else.";
    return null;
  },
  service(s) {
    if (!s.setUp) return "sandbox/c24 does not exist. Run bash setup.sh in this folder first.";
    if (s.service.NeedDaemonReload === "yes") return "You changed the unit file, but systemd still runs its old copy. Run systemctl --user daemon-reload, then start it again.";
    if (s.service.ActiveState !== "active") return `lnx-c24-notes.service is ${s.service.ActiveState} (status ${s.service.ExecMainStatus}). Read its own words: journalctl --user -u lnx-c24-notes -n 5 --no-pager.`;
    if (s.service.user !== s.me) return `The service runs as ${s.service.user}, not as you (${s.me}). A user unit runs as you; do not start the app by hand.`;
    if (s.http.local !== "ok") return "The service is active but does not answer ok on 127.0.0.1:3124/health. Check the port with ss -ltnp.";
    return null;
  },
  owner(s) {
    if (!s.setUp) return "sandbox/c24 does not exist. Run bash setup.sh in this folder first.";
    if (!s.notes.firstThreeIntact) return "The three old notes are gone or changed. A new empty notes.log would be writable, but the notes are lost.";
    if (s.notes.otherWrite) return `notes.log has mode ${s.notes.mode}: every user may change the notes. Take w away from others, and fix the owner instead.`;
    if (s.http.post !== "201") return `A note does not save: a POST to /note got ${s.http.post}, not 201. Fix missions 1 and 2 first, then post a note yourself with curl and read the answer.`;
    if (s.notes.owner !== s.me) return `A note saves, but notes.log belongs to ${s.notes.owner}, not to the user the service runs as. Read ls -l sandbox/c24/data/notes.log.`;
    return null;
  },
  name(s) {
    if (!s.setUp) return "sandbox/c24 does not exist. Run bash setup.sh in this folder first.";
    if (s.name.lines > 1) return `/etc/hosts names notes.lnx-c24.test on ${s.name.lines} lines, and programs use the first. Change the old line instead of adding one.`;
    if (s.name.first !== "127.0.0.1") return `notes.lnx-c24.test gives ${s.name.first ?? "no address"}, not this machine. Ask where the name goes the way programs do, then find the line that says so.`;
    if (s.http.byName !== "ok") return "The name gives 127.0.0.1, but http://notes.lnx-c24.test:3124/health does not answer ok. Fix the service first.";
    return null;
  },
};

for (const [fault, label] of [
  ["disk", "disk: the notes disk is mounted from one correct fstab line, and the three old notes are there"],
  ["service", "service: lnx-c24-notes.service is active, runs as you and answers ok"],
  ["owner", "permissions: notes.log is yours, not open to every user, and a note saves (201)"],
  ["name", "name: notes.lnx-c24.test gives 127.0.0.1 on one line, and the page opens by name"],
]) {
  test(label, { skip: why ?? false }, async () => {
    if (reference) {
      assert.equal(checks[fault](load("state-fixed.json")), null, `the fixed reference state fails the ${fault} check`);
      assert.notEqual(checks[fault](load("state-broken.json")), null, `the broken reference state passes the ${fault} check, so it proves nothing`);
      return;
    }
    const problem = checks[fault](await state());
    assert.equal(problem, null, problem ?? "");
  });
}

test("the round: all four faults fixed, and the time it took", { skip: why ?? false }, async () => {
  const s = reference ? load("state-fixed.json") : await state();
  const fixed = Object.keys(checks).filter((f) => checks[f](s) === null).length;
  writeFact("c24.p1.faults_fixed_count", fixed);
  assert.ok(s.startedAt, "setup.sh did not record a start time. Run it again after bash undo.sh.");
  const minutes = Math.round((s.probedAt - s.startedAt) / 6) / 10;
  writeFact("c24.p1.minutes_taken", minutes);
  assert.equal(fixed, 4, `${fixed} of 4 faults fixed after ${minutes} minutes. The tests above say which are left.`);
  if (minutes > TIME_BOX_MIN) console.log(`# all four fixed, in ${minutes} minutes: over the ${TIME_BOX_MIN}-minute time box (TIMED.md says how that is scored)`);
});
