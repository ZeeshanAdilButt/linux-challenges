// Challenge 5, part 3: lnx-c5-daftar.service comes back by itself after the machine restarts.
// A test cannot restart your machine, so it checks the three things that make it work, and the evidence
// that you did restart: the unit is enabled, lingering is on for your user, and this boot started after
// you enabled the unit. It never changes the linger setting and never calls sudo.
// With LNX_REFERENCE=1 it enables the unit itself, and skips the boot check (it cannot restart the machine).
// Needs systemd: WSL2 with systemd on, or a virtual machine. It skips everywhere else.
// Run: node --test challenges/challenge-5-a-service/part-3-survive-a-reboot/test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import { run, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { UNIT, WANTS_LINK, show, sc, request, unitPort, bootTime, installReferenceIfAsked } from "../unit.mjs";

const why = needs({ systemd: true });
const me = os.userInfo().username;

before(async () => {
  if (why) return;
  await installReferenceIfAsked();
  if (process.env.LNX_REFERENCE) sc(`enable ${UNIT}`);
});

test(`${UNIT} is enabled, so it starts when your service manager starts`, (t) => {
  if (why) return t.skip(why);
  const state = sc(`is-enabled ${UNIT}`).stdout.trim();
  assert.equal(state, "enabled",
    `systemctl --user is-enabled says ${state || "nothing"}. start runs it now; enable links it to default.target for every later start. Run: systemctl --user enable ${UNIT}`);
  assert.ok(fs.existsSync(WANTS_LINK), `There is no link ${WANTS_LINK}. Check that [Install] says WantedBy=default.target, then enable it again.`);
  writeFact("c5.p3.enabled_text", state);
});

test(`lingering is on for ${me}, so your services start at boot, before you log in`, (t) => {
  if (why) return t.skip(why);
  const r = run(`loginctl show-user ${me} -p Linger`);
  const linger = r.stdout.trim().replace(/^Linger=/, "");
  assert.equal(linger, "yes",
    `Linger is ${linger || "unknown"} for ${me}. Without it, your user services start only when you log in. Run: loginctl enable-linger. If that says Access denied, run: sudo loginctl enable-linger ${me} (README, step 3).`);
  writeFact("c5.p3.linger_text", linger);
});

test("the machine has restarted since you enabled the unit", (t) => {
  if (why) return t.skip(why);
  if (process.env.LNX_REFERENCE) return t.skip("the reference run cannot restart the machine; this check runs after a real restart");
  assert.ok(fs.existsSync(WANTS_LINK), `Enable the unit first: systemctl --user enable ${UNIT}`);
  const enabledAt = Math.floor(fs.lstatSync(WANTS_LINK).mtimeMs / 1000);
  const bootedAt = bootTime();
  assert.ok(bootedAt > enabledAt,
    `This machine last started at ${new Date(bootedAt * 1000).toISOString()}, before you enabled the unit at ${new Date(enabledAt * 1000).toISOString()}. Restart it now: sudo reboot in a VM, or wsl --shutdown in Windows PowerShell for WSL2 (README, step 5). Then run this test again.`);
});

test("after the restart, daftar-api came back by itself and answers /health", async (t) => {
  if (why) return t.skip(why);
  const p = show("ActiveState", "SubState", "ActiveEnterTimestampMonotonic");
  assert.equal(p.ActiveState, "active",
    `${UNIT} is ${p.ActiveState} (${p.SubState}) after the restart. Read why: journalctl --user -u ${UNIT} -b`);
  const port = unitPort();
  const r = await request(port, "/health");
  assert.equal(r.status, 200, `GET /health on port ${port} gave ${r.status ?? r.error}. Read: journalctl --user -u ${UNIT} -b -n 20`);
  // Microseconds after boot at which the current run of the service became active.
  writeFact("c5.p3.up_after_boot_s", Math.round(Number(p.ActiveEnterTimestampMonotonic) / 1e5) / 10);
});
