// Challenge 24: read the state of the notes box, the way the test sees it.
// It only reads, with one exception: it posts one test note, which adds a line to notes.log.
// Run on Linux: node challenges/challenge-24-broken-box/part-1-the-round/probe.mjs
// It prints the state as JSON. reference/state-*.json have the same shape.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT } from "../../../toolkit/sh.mjs";

export const BOX = path.join(ROOT, "sandbox", "c24");
export const DATA = path.join(BOX, "data");
export const IMG = path.join(BOX, "data.img");
export const UNIT = "lnx-c24-notes.service";
export const PORT = 3124;
export const NAME = "notes.lnx-c24.test";

const read = (file) => { try { return fs.readFileSync(file, "utf8"); } catch { return null; } };
const curl = (args) => run(`curl -s --max-time 3 ${args}`, { timeout: 8000 }).stdout.trim();

/** The mount at exactly DATA, from /proc/self/mounts, or null. */
function mountAt(dir) {
  const want = fs.existsSync(dir) ? fs.realpathSync(dir) : dir;
  for (const line of (read("/proc/self/mounts") ?? "").split("\n")) {
    const [source, target, type] = line.split(" ");
    if (target && target.replace(/\\040/g, " ") === want) return { source, type };
  }
  return null;
}

/** The lines of /etc/fstab, not comments, whose folder (second field) is dir. */
function fstabLinesFor(dir) {
  const names = new Set([dir, fs.existsSync(dir) ? fs.realpathSync(dir) : dir]);
  return (read("/etc/fstab") ?? "").split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#"))
    .map((l) => l.split(/\s+/))
    .filter((f) => {
      const target = (f[1] ?? "").replace(/\\040/g, " ");
      return names.has(target) || (fs.existsSync(target) && names.has(fs.realpathSync(target)));
    });
}

function userOfPid(pid) {
  const status = read(`/proc/${pid}/status`);
  const uid = status?.match(/^Uid:\s+(\d+)/m)?.[1];
  if (uid === undefined) return null;
  return run(`getent passwd ${uid} | cut -d: -f1`).stdout.trim() || uid;
}

export function probe() {
  const me = os.userInfo().username;
  const started = Number(read(path.join(BOX, ".started")) ?? NaN);
  const state = { me, setUp: fs.existsSync(BOX), startedAt: Number.isFinite(started) ? started : null, probedAt: Math.floor(Date.now() / 1000) };

  // The notes disk: the file data.img, meant to be mounted on DATA through a loop device by its fstab line.
  const mount = mountAt(DATA);
  const lines = fstabLinesFor(DATA);
  state.disk = {
    mounted: mount !== null && mount.type === "ext4" && mount.source.startsWith("/dev/loop"),
    type: mount?.type ?? null,
    fstabLines: lines.length,
    fstabType: lines.length === 1 ? lines[0][2] ?? null : null,
  };

  const log = path.join(DATA, "notes.log");
  const want = (read(path.join(BOX, ".first3.sha256")) ?? "").trim();
  const text = read(log);
  const first3 = text === null ? null : text.split("\n").slice(0, 3).join("\n") + "\n";
  let owner = null;
  let mode = null;
  try {
    const st = fs.statSync(log);
    owner = run(`stat -c %U "${log}"`).stdout.trim();
    mode = (st.mode & 0o777).toString(8);
  } catch { /* no log */ }
  state.notes = {
    firstThreeIntact: first3 !== null && want !== "" && crypto.createHash("sha256").update(first3).digest("hex") === want,
    owner,
    mode,
    otherWrite: mode === null ? null : (parseInt(mode, 8) & 0o002) !== 0,
  };

  const show = run(`systemctl --user show ${UNIT} -p ActiveState -p Result -p ExecMainStatus -p MainPID -p NeedDaemonReload -p LoadState`).stdout;
  const p = Object.fromEntries(show.split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
  state.service = {
    LoadState: p.LoadState ?? null,
    ActiveState: p.ActiveState ?? null,
    Result: p.Result ?? null,
    ExecMainStatus: p.ExecMainStatus ?? null,
    NeedDaemonReload: p.NeedDaemonReload ?? null,
    user: Number(p.MainPID) > 0 ? userOfPid(p.MainPID) : null,
  };

  state.http = {
    local: curl(`http://127.0.0.1:${PORT}/health`) || null,
    post: curl(`-o /dev/null -w '%{http_code}' -X POST --data 'probe from test.mjs' http://127.0.0.1:${PORT}/note`) || null,
    byName: curl(`http://${NAME}:${PORT}/health`) || null,
  };

  const hosts = read("/etc/hosts") ?? "";
  state.name = {
    first: run(`getent ahostsv4 ${NAME} | awk 'NR == 1 {print $1}'`).stdout.trim() || null,
    lines: hosts.split("\n").filter((l) => !l.trim().startsWith("#") && l.split(/\s+/).includes(NAME)).length,
  };
  return state;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(probe(), null, 2));
}
