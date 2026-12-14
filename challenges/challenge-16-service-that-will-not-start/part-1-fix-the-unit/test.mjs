// Challenge 16: lnx-c16-notes.service failed three ways and did not start at boot.
// The first two tests read your fix.sh and run everywhere. The others check the live service with
// systemctl, getent and an HTTP request, so they need systemd (WSL2 with systemd on, or a VM).
// The test never calls sudo and never changes the service. You install it and fix it (README).
// Run: node --test challenges/challenge-16-service-that-will-not-start/part-1-fix-the-unit/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { run, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const fix = pick(here, "fix.sh");
const NAME = "lnx-c16-notes";
const UNIT = `${NAME}.service`;
const PROGRAM = "/opt/lnx-c16-notes/notes-server";
const CONF = "/etc/lnx-c16-notes.conf";
const why = needs({ systemd: true });
const code = fs.readFileSync(fix, "utf8").split("\n").filter((line) => !/^\s*#/.test(line)).join("\n");
const show = (prop) => run(`systemctl show -p ${prop} --value ${UNIT}`).stdout.trim();
const get = (url) => new Promise((resolve) => {
  http.get(url, (res) => {
    let body = "";
    res.on("data", (c) => { body += c; });
    res.on("end", () => resolve({ status: res.statusCode, body }));
  }).on("error", (e) => resolve({ status: 0, body: e.code }));
});
const installed = () => assert.equal(show("LoadState"), "loaded", `systemd has not loaded ${UNIT}. Install it first: sudo bash ${path.relative(process.cwd(), path.join(here, "setup.sh"))}`);

test("fix.sh has one fix for each of the four faults", () => {
  assert.match(code, /useradd\b[^\n]*(--system|-r\b)[^\n]*/, "Fault 1: fix.sh has no useradd --system line for the user in User=. A service user is a system user.");
  assert.match(code, /chmod\s+(755|0755|a\+x|o\+x|\+x)\s+\S*notes-server/, "Fault 2: fix.sh does not give the program the x bit for others. Use chmod 755 on /opt/lnx-c16-notes/notes-server.");
  assert.match(code, /(chgrp|chown\s+[^\s:]*:)\s*\S*\s*\S*lnx-c16-notes\.conf/, "Fault 3: fix.sh does not give the config to the group lnx-c16-notes. Use chgrp.");
  assert.match(code, /WantedBy=multi-user\.target/, "Fault 4: fix.sh does not add WantedBy=multi-user.target, so enable has nothing to link.");
  assert.match(code, /systemctl\s+enable\b/, "Fault 4: fix.sh never runs systemctl enable, so the service will not start at boot.");
  assert.match(code, /daemon-reload/, "Fault 4: fix.sh edits the unit but never runs systemctl daemon-reload, so systemd keeps the old copy.");
});

test("fix.sh keeps the service safe: no 777, no root, no open secret", () => {
  assert.doesNotMatch(code, /777|775|666/, "fix.sh opens a file to write for group or others. A program or a config must be writable by root only.");
  assert.doesNotMatch(code, /User=root|sed[^\n]*User=/, "fix.sh changes User=. Keep User=lnx-c16-notes and create that user instead, so the service does not run as root.");
  assert.doesNotMatch(code, /chmod\s+(644|0644|a\+r|o\+r)\s+\S*\.conf/, "fix.sh lets every user read the config, which holds a token. Use 640 with the group lnx-c16-notes.");
});

test("the user lnx-c16-notes is a system user with no login", (t) => {
  if (why) return t.skip(why);
  const r = run(`getent passwd ${NAME}`);
  assert.equal(r.code, 0, `There is no user ${NAME}. The status said 217/USER. Create it: sudo useradd --system --no-create-home --shell /usr/sbin/nologin ${NAME}`);
  const [, , uid, , , , shell] = r.stdout.trim().split(":");
  assert.ok(Number(uid) < 1000, `${NAME} has UID ${uid}, like a person. Remove it with sudo userdel ${NAME} and create it again with useradd --system.`);
  assert.match(shell, /nologin|false/, `${NAME} has the shell ${shell}, so it could log in. Use /usr/sbin/nologin.`);
  assert.equal(show("User"), NAME, `The unit says User=${show("User") || "(nothing)"}. Put User=${NAME} back, so the service does not run as root.`);
  writeFact("c16.p1.service_uid_number", Number(uid));
});

test("the program can be run by the service and changed only by root", (t) => {
  if (why) return t.skip(why);
  const st = fs.statSync(PROGRAM);
  assert.equal(st.uid, 0, `${PROGRAM} no longer belongs to root. A service must not own its program: sudo chown root:root ${PROGRAM}`);
  assert.ok(st.mode & 0o001, `${PROGRAM} has no x for others, and the service user is neither its owner nor in its group. The status said 203/EXEC. Use chmod 755.`);
  assert.equal(st.mode & 0o022, 0, `Group or others may change ${PROGRAM}. Use 755, not 775 or 777.`);
});

test("the config is readable by the service's group and by nobody else", (t) => {
  if (why) return t.skip(why);
  const st = fs.statSync(CONF);
  const group = run(`getent group ${st.gid}`).stdout.split(":")[0];
  assert.equal(group, NAME, `${CONF} belongs to the group ${group || st.gid}. Give it to ${NAME}: sudo chgrp ${NAME} ${CONF}`);
  assert.ok(st.mode & 0o040, `The group may not read ${CONF}. The journal said the program cannot read it. Use chmod 640.`);
  assert.equal(st.mode & 0o007, 0, `Others may read ${CONF}, and it holds a token. The last digit of the mode must be 0.`);
});

test("lnx-c16-notes.service is active and answers on 127.0.0.1:3166", async (t) => {
  if (why) return t.skip(why);
  installed();
  const active = run(`systemctl is-active ${UNIT}`).stdout.trim();
  assert.equal(active, "active", `${UNIT} is ${active}. Read why with: systemctl status ${UNIT} and journalctl -u ${UNIT} -n 20`);
  let page = { status: 0, body: "" };
  for (let i = 0; i < 10 && page.status !== 200; i += 1) {
    page = await get("http://127.0.0.1:3166/");
    if (page.status !== 200) await new Promise((r) => setTimeout(r, 300));
  }
  assert.equal(page.status, 200, `Nothing answers on 127.0.0.1:3166 (${page.body}). Check the last lines of journalctl -u ${UNIT}.`);
  assert.match(page.body, /lnx-c16 notes/, "Something else answers on port 3166. Check with: ss -ltnp 'sport = :3166'");
  writeFact("c16.p1.main_pid_number", Number(show("MainPID")));
});

test("lnx-c16-notes.service starts at boot, and systemd has read the file you changed", (t) => {
  if (why) return t.skip(why);
  installed();
  const enabled = run(`systemctl is-enabled ${UNIT}`).stdout.trim();
  assert.equal(enabled, "enabled", `systemctl is-enabled says ${enabled}. static means the unit has no [Install] section: add WantedBy=multi-user.target, then sudo systemctl daemon-reload and sudo systemctl enable ${UNIT}`);
  assert.equal(show("NeedDaemonReload"), "no", "The unit file changed after systemd read it. Run: sudo systemctl daemon-reload");
  assert.ok(fs.existsSync(`/etc/systemd/system/multi-user.target.wants/${UNIT}`), `There is no link in /etc/systemd/system/multi-user.target.wants. Check WantedBy= in the [Install] section.`);
  writeFact("c16.p1.enabled_state", enabled);
});
