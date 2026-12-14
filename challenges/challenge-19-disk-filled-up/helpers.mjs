// Helpers shared by the tests of challenge 19. No npm dependencies.
import fs from "node:fs";
import path from "node:path";
import { run, sandbox, removeInSandbox } from "../../toolkit/sh.mjs";

export const CHALLENGE = path.dirname(new URL(import.meta.url).pathname);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** A fresh folder sandbox/c19/<name>, emptied first. */
export function freshDir(name) {
  const dir = path.join(sandbox(19), name);
  stopWorker(path.join(dir, "log"));
  removeInSandbox(dir);
  fs.mkdirSync(dir, { recursive: true });
  return fs.realpathSync(dir);
}

/** The PID in LOGDIR/worker.pid when that process is a running lnx-c19-worker, else null. */
export function workerPid(logdir) {
  try {
    const pid = Number(fs.readFileSync(path.join(logdir, "worker.pid"), "utf8").trim());
    const cmd = run(`ps -o command= -p ${pid}`).stdout;
    return /lnx-c19-worker/.test(cmd) ? pid : null;
  } catch {
    return null;
  }
}

/** Start a worker in LOGDIR (optionally filling debug.log with fillMb MiB) and wait for its pid file. */
export async function startWorker(logdir, fillMb = 0) {
  fs.mkdirSync(logdir, { recursive: true });
  run(`LNX_C19_FILL_MB=${fillMb} nohup node "${path.join(CHALLENGE, "lnx-c19-worker.mjs")}" "${logdir}" > "${logdir}/worker.out" 2>&1 < /dev/null &`);
  for (let i = 0; i < 100 && !workerPid(logdir); i += 1) await sleep(100);
  const pid = workerPid(logdir);
  if (!pid) throw new Error(`the test could not start lnx-c19-worker: ${fs.readFileSync(path.join(logdir, "worker.out"), "utf8")}`);
  return pid;
}

/** Stop the worker of LOGDIR by its PID, if it runs. */
export function stopWorker(logdir) {
  const pid = workerPid(logdir);
  if (pid) {
    try { process.kill(pid, "SIGTERM"); } catch { /* already gone */ }
  }
}

/** Deleted files under LOGDIR that some process still holds open: [{ pid, bytes, name }]. */
export function heldDeleted(logdir) {
  const out = [];
  if (run("command -v lsof").code === 0) {
    for (const line of run("lsof -nP +L1 2>/dev/null").stdout.split("\n").slice(1)) {
      const f = line.trim().split(/\s+/);
      if (f.length >= 10 && line.includes(`${logdir}/`)) out.push({ pid: Number(f[1]), bytes: Number(f[6]), name: f[9] });
    }
    return out;
  }
  for (const pid of fs.readdirSync("/proc").filter((p) => /^\d+$/.test(p))) {
    let fds = [];
    try { fds = fs.readdirSync(`/proc/${pid}/fd`); } catch { continue; }
    for (const fd of fds) {
      let target = "";
      try { target = fs.readlinkSync(`/proc/${pid}/fd/${fd}`); } catch { continue; }
      if (target.startsWith(`${logdir}/`) && target.endsWith(" (deleted)")) {
        let bytes = 0;
        try { bytes = fs.statSync(`/proc/${pid}/fd/${fd}`).size; } catch { /* closed meanwhile */ }
        out.push({ pid: Number(pid), bytes, name: target.replace(/ \(deleted\)$/, "") });
      }
    }
  }
  return out;
}

/** Wait until FILE is at least bytes long. */
export async function waitForSize(file, bytes, ms = 15000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    try { if (fs.statSync(file).size >= bytes) return true; } catch { /* not there yet */ }
    await sleep(100);
  }
  return false;
}

export { sleep };
