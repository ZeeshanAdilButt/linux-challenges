// Challenge 26: read the state of the reports service and its folder, the way the test sees it.
// It only reads. It never uses sudo: it reads the folder as a member of lnx-c26-team with sg,
// because setup.sh added you to that group.
// Run on Linux: node challenges/challenge-26-service-and-permissions/part-1-the-round/probe.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT } from "../../../toolkit/sh.mjs";

export const BOX = path.join(ROOT, "sandbox", "c26");
export const OUT = "/srv/lnx-c26-reports/out";
export const UNIT = "lnx-c26-reports.service";
export const TEAM = "lnx-c26-team";
export const PORT = 3126;
const read = (file) => { try { return fs.readFileSync(file, "utf8"); } catch { return null; } };
const shq = (s) => `'${s.replace(/'/g, "'\\''")}'`;
const asTeam = (cmd) => run(`sg ${TEAM} -c ${shq(cmd)}`, { timeout: 10000 });

function userOfPid(pid) {
  const uid = read(`/proc/${pid}/status`)?.match(/^Uid:\s+(\d+)/m)?.[1];
  if (uid === undefined) return null;
  return run(`getent passwd ${uid} | cut -d: -f1`).stdout.trim() || uid;
}

export function probe() {
  const started = Number(read(path.join(BOX, ".started")) ?? NaN);
  const show = run(`systemctl show ${UNIT} -p LoadState -p ActiveState -p ExecMainStatus -p MainPID -p NeedDaemonReload -p User -p UMask`).stdout;
  const p = Object.fromEntries(show.split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
  const pid = Number(p.MainPID) || 0;
  const umaskRunning = pid > 0 ? (read(`/proc/${pid}/status`)?.match(/^Umask:\s+(\d+)/m)?.[1] ?? null) : null;

  // The folder itself: its parent is 755, so anyone may stat it.
  const dir = run(`stat -c '%a %G' ${OUT} 2>/dev/null`).stdout.trim().split(" ");
  // The files: only a member of the team may enter the folder.
  const listing = asTeam(`for f in ${OUT}/*.txt; do [ -e "$f" ] || continue; if [ -r "$f" ]; then r=yes; else r=no; fi; printf '%s %s %s %s\\n' "$(basename "$f")" "$(stat -c %a "$f")" "$(stat -c %G "$f")" "$r"; done`);
  const files = listing.stdout.trim() === "" ? [] : listing.stdout.trim().split("\n").map((l) => {
    const [name, mode, group, readable] = l.split(" ");
    return { name, mode, group, teamCanRead: readable === "yes" };
  });

  return {
    me: os.userInfo().username,
    setUp: fs.existsSync(BOX),
    startedAt: Number.isFinite(started) ? started : null,
    probedAt: Math.floor(Date.now() / 1000),
    inTeam: asTeam("true").code === 0,
    service: {
      LoadState: p.LoadState ?? null,
      ActiveState: p.ActiveState ?? null,
      ExecMainStatus: p.ExecMainStatus ?? null,
      NeedDaemonReload: p.NeedDaemonReload ?? null,
      User: p.User ?? null,
      UMask: p.UMask ?? null,
      runsAs: pid > 0 ? userOfPid(pid) : null,
      umaskRunning,
      health: run(`curl -s --max-time 3 http://127.0.0.1:${PORT}/health`).stdout.trim() || null,
    },
    extraAccount: run("getent passwd lnx-c26-report").code === 0,
    folder: { mode: dir[0] || null, group: dir[1] || null },
    files,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(probe(), null, 2));
}
