// Challenge 5, part 2: when daftar-api crashes, systemd starts it again; when you stop it, it stays stopped.
// The test sends SIGKILL to the main process of lnx-c5-daftar.service, and only to that PID, which belongs to
// the unit you made in part 1. It waits for systemd to start a new one, reads NRestarts and the journal,
// then times systemctl --user stop and checks that no restart follows. It starts the service again at the end.
// Needs systemd: WSL2 with systemd on, or a virtual machine. It skips everywhere else.
// Run: node --test challenges/challenge-5-a-service/part-2-crash-and-restart/test.mjs
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { run, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { UNIT, show, sc, seconds, sleep, unitPort, waitForHealth, installReferenceIfAsked } from "../unit.mjs";

const why = needs({ systemd: true });
let ready = false;           // the service ran and answered before the crash
let first;                   // { pid, restarts }
let second;                  // { pid, restarts, state }
let restartMs = null;
let journal = "";
let stopMs = null;
let afterStop;               // { state, restarts }
let port;
let restartSec;

before(async () => {
  if (why) return;
  await installReferenceIfAsked();
  port = unitPort();
  const p = show("ActiveState", "MainPID", "NRestarts", "RestartUSec", "Restart");
  restartSec = seconds(p.RestartUSec);
  ready = p.ActiveState === "active" && Number(p.MainPID) > 0 && p.Restart === "on-failure" && await waitForHealth(port, 3000);
  if (!ready) return;
  first = { pid: Number(p.MainPID), restarts: Number(p.NRestarts) };

  // 1. The crash: SIGKILL to the unit's main process, which cannot catch it.
  const since = Math.floor(Date.now() / 1000) - 1;
  const killedAt = Date.now();
  process.kill(first.pid, "SIGKILL");
  const until = killedAt + (restartSec + 15) * 1000;
  while (Date.now() < until) {
    const q = show("ActiveState", "MainPID", "NRestarts");
    if (q.ActiveState === "active" && Number(q.MainPID) > 0 && Number(q.MainPID) !== first.pid
        && await waitForHealth(port, 200)) {
      restartMs = Date.now() - killedAt;
      break;
    }
    await sleep(200);
  }
  const q = show("ActiveState", "MainPID", "NRestarts");
  second = { pid: Number(q.MainPID), restarts: Number(q.NRestarts), state: q.ActiveState };
  journal = run(`journalctl --user -u ${UNIT} --since @${since} --no-pager -o cat`).stdout;

  // 2. A stop you ask for: SIGTERM from systemd, and no restart afterwards.
  if (restartMs !== null) {
    const t0 = Date.now();
    sc(`stop ${UNIT}`, 120000);
    stopMs = Date.now() - t0;
    await sleep((restartSec + 1) * 1000);
    const s = show("ActiveState", "NRestarts");
    afterStop = { state: s.ActiveState, restarts: Number(s.NRestarts) };
  }
});

// Leave the service running for part 3, the way part 1 left it.
after(async () => {
  if (why || !ready) return;
  if (show("ActiveState").ActiveState !== "active") sc(`start ${UNIT}`);
  await waitForHealth(port, 10000);
});

const NOT_READY = `${UNIT} is not running with Restart=on-failure. Finish part 1 first: node --test challenges/challenge-5-a-service/part-1-the-unit-file/test.mjs`;

test(`${UNIT} is running before the crash`, (t) => {
  if (why) return t.skip(why);
  assert.ok(ready, NOT_READY);
});

test("after SIGKILL, systemd starts daftar-api again with a new PID", (t) => {
  if (why) return t.skip(why);
  assert.ok(ready, NOT_READY);
  assert.equal(second.state, "active",
    `After the crash ${UNIT} is ${second.state}, ${restartSec + 15} s later. Read why: systemctl --user status ${UNIT}`);
  assert.notEqual(second.pid, first.pid, `The main PID is still ${first.pid}. The crash did not happen, or systemd did not notice. Read: journalctl --user -u ${UNIT} -n 20`);
  assert.ok(restartMs !== null, `A new process started, but /health on port ${port} did not answer. Read: journalctl --user -u ${UNIT} -n 20`);
  writeFact("c5.p2.old_pid_number", first.pid);
  writeFact("c5.p2.new_pid_number", second.pid);
  writeFact("c5.p2.restart_ms", restartMs);
});

test("NRestarts went up by one", (t) => {
  if (why) return t.skip(why);
  assert.ok(ready, NOT_READY);
  assert.equal(second.restarts, first.restarts + 1,
    `NRestarts went from ${first.restarts} to ${second.restarts}. One crash should add one automatic restart. Check with: systemctl --user show ${UNIT} -p NRestarts`);
  writeFact("c5.p2.nrestarts_count", second.restarts);
});

test("the journal records the crash and the restart", (t) => {
  if (why) return t.skip(why);
  assert.ok(ready, NOT_READY);
  assert.ok(journal.trim() !== "",
    `journalctl printed nothing for ${UNIT}. Try it yourself: journalctl --user -u ${UNIT} -n 20. If it says you cannot see the journal, run id and check that you are in the group adm or systemd-journal (chapter 8.7).`);
  assert.match(journal, /status=9\/KILL/, "The journal has no line with status=9/KILL. systemd writes it when the main process is ended by SIGKILL.");
  assert.match(journal, /restart counter is at \d+|Scheduled restart job/,
    "The journal has no line about a scheduled restart. Check that Restart=on-failure is in the [Service] section and that you ran daemon-reload.");
});

test("systemctl --user stop ends it within 10 s, and it stays stopped", (t) => {
  if (why) return t.skip(why);
  assert.ok(ready && restartMs !== null, NOT_READY);
  assert.ok(stopMs < 10000,
    `The stop took ${stopMs} ms. systemd sends SIGTERM, waits up to TimeoutStopSec (90 s by default), then sends SIGKILL. A server that ignores SIGTERM makes you wait: compare your handler with challenge 3, part 2.`);
  assert.equal(afterStop.state, "inactive",
    `${restartSec + 1} s after the stop, ${UNIT} is ${afterStop.state}. systemd never restarts a service after a stop you asked for. Read what started it: journalctl --user -u ${UNIT} -n 20`);
  // systemd 255 sets NRestarts back to 0 when you stop the service by hand, so it may go down; it must not go up.
  assert.ok(afterStop.restarts <= second.restarts, `NRestarts went up after a stop you asked for. Read what happened: journalctl --user -u ${UNIT} -n 20`);
  writeFact("c5.p2.stop_ms", stopMs);
});
