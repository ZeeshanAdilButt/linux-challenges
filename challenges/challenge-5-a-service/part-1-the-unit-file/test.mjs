// Challenge 5, part 1: daftar-api runs as the systemd user service lnx-c5-daftar.service.
// The test reads what systemd loaded (systemctl --user show), then asks the running service for /health
// and posts one note. It never installs or starts your unit; you do that (README, steps 3 to 6).
// With LNX_REFERENCE=1 it installs the reference unit first, with this machine's paths.
// Needs systemd: WSL2 with systemd on, or a virtual machine. It skips everywhere else.
// Run: node --test challenges/challenge-5-a-service/part-1-the-unit-file/test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ROOT, run, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import {
  UNIT, UNIT_FILE, INSTALL, expectedUnitText, show, seconds, envValue, request, installReferenceIfAsked,
} from "../unit.mjs";

const why = needs({ systemd: true });
const NOT_LOADED = `systemd has not loaded ${UNIT}. Install it first: ${INSTALL}`;

before(async () => {
  if (!why) await installReferenceIfAsked();
});

function loaded() {
  const p = show("LoadState", "NeedDaemonReload");
  assert.equal(p.LoadState, "loaded", NOT_LOADED);
  return p;
}

test(`${UNIT} is installed in ~/.config/systemd/user`, (t) => {
  if (why) return t.skip(why);
  assert.ok(fs.existsSync(UNIT_FILE), `There is no ${UNIT_FILE}. Copy your file there: ${INSTALL}`);
  const installed = fs.readFileSync(UNIT_FILE, "utf8").trim();
  assert.equal(installed, expectedUnitText().trim(),
    `The installed ${UNIT_FILE} is not the same as the file you edited in this folder. Copy it again, then run systemctl --user daemon-reload.`);
});

test("systemd has loaded the file you installed", (t) => {
  if (why) return t.skip(why);
  const p = loaded();
  assert.equal(p.NeedDaemonReload, "no",
    `The file changed after systemd read it. Run: systemctl --user daemon-reload, then systemctl --user restart ${UNIT}`);
});

test("ExecStart starts Node.js 22 or later, with full paths to node and to server.mjs", (t) => {
  if (why) return t.skip(why);
  loaded();
  const exec = show("ExecStart").ExecStart ?? "";
  const program = exec.match(/path=(\S+)/)?.[1] ?? "";
  const argv = (exec.match(/argv\[\]=([^;]*)/)?.[1] ?? "").trim().split(/\s+/);
  assert.ok(program.startsWith("/"),
    `ExecStart runs ${program || "(nothing)"}, not a full path. systemd does not use your shell's PATH, and node from nvm is in your home folder. Print the full path with: command -v node`);
  assert.ok(fs.existsSync(program), `ExecStart names ${program}, but there is no such file. Print the right one with: command -v node`);
  const version = run(`'${program}' --version`).stdout.trim();
  const major = Number(version.replace(/^v/, "").split(".")[0]);
  assert.ok(major >= 22,
    `${program} is Node.js ${version || "(no version)"}. daftar-api needs 22 or later. If it is /usr/bin/node, that is the apt package (chapter 8.2); use the node from nvm.`);
  const script = argv[1] ?? "";
  assert.ok(script.startsWith("/") && script.endsWith(path.join("daftar-api", "server.mjs")),
    `The second word of ExecStart is ${script || "(missing)"}. Give the full path to server.mjs, for example ${path.join(ROOT, "daftar-api", "server.mjs")}`);
  assert.ok(fs.existsSync(script), `There is no file ${script}. Check the path with: ls -l ${path.join(ROOT, "daftar-api", "server.mjs")}`);
});

test("WorkingDirectory is the root of your repository", (t) => {
  if (why) return t.skip(why);
  loaded();
  const wd = show("WorkingDirectory").WorkingDirectory ?? "";
  const real = fs.existsSync(wd) ? fs.realpathSync(wd) : wd;
  assert.equal(real, fs.realpathSync(ROOT),
    `WorkingDirectory is ${wd || "(not set)"}. It should be the root of your repository, ${ROOT}, because DATA_DIR=sandbox/c5/data is read from there. In the repository, realpath . prints it.`);
});

test("Restart=on-failure, with RestartSec between 1 and 60 seconds", (t) => {
  if (why) return t.skip(why);
  loaded();
  const p = show("Restart", "RestartUSec");
  assert.equal(p.Restart, "on-failure",
    `Restart is ${p.Restart}. With no, systemd leaves daftar-api down after a crash. Add Restart=on-failure in [Service] (chapter 8.4).`);
  const s = seconds(p.RestartUSec);
  assert.ok(s >= 1 && s <= 60,
    `RestartSec is ${p.RestartUSec}. The default, 100ms, retries so fast that a crash loop hits the start limit within a second. Set RestartSec=2s.`);
  writeFact("c5.p1.restart_sec_s", s);
});

test("the service is running and answers /health on its port", async (t) => {
  if (why) return t.skip(why);
  loaded();
  const p = show("ActiveState", "SubState", "MainPID", "Environment");
  const port = Number(envValue(p.Environment, "PORT") ?? 3000);
  assert.equal(p.ActiveState, "active",
    `${UNIT} is ${p.ActiveState} (${p.SubState}). Start it with systemctl --user start ${UNIT}, then read why it stopped: systemctl --user status ${UNIT}`);
  const r = await request(port, "/health");
  assert.equal(r.status, 200, `GET /health on port ${port} gave ${r.status ?? r.error}. Read the last lines: journalctl --user -u ${UNIT} -n 20`);
  writeFact("c5.p1.port_number", port);
  writeFact("c5.p1.health_status_code", r.status);
});

test("a note lands in sandbox/c5/data, inside your repository", async (t) => {
  if (why) return t.skip(why);
  loaded();
  const p = show("Environment", "WorkingDirectory");
  const wd = p.WorkingDirectory ?? "";
  // Post only when the note would land in the sandbox: with a wrong WorkingDirectory it would land elsewhere.
  assert.ok(fs.existsSync(wd) && fs.realpathSync(wd) === fs.realpathSync(ROOT),
    `Fix WorkingDirectory first (the test above). The test does not post a note while it would land outside sandbox/.`);
  const port = Number(envValue(p.Environment, "PORT") ?? 3000);
  const text = `challenge 5 test note ${Date.now()}`;
  const r = await request(port, "/note", { method: "POST", body: text });
  assert.equal(r.status, 201, `POST /note gave ${r.status ?? r.error}. Is the service running? systemctl --user status ${UNIT}`);
  const file = path.join(ROOT, "sandbox", "c5", "data", "notes.log");
  const saved = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  assert.ok(saved.includes(text),
    `The note was saved, but not in ${file}. DATA_DIR=sandbox/c5/data is a relative path, so it is read from WorkingDirectory. Look for it with: find ~/linux-challenges -name notes.log`);
});
