// Small helpers for the challenge tests. No npm dependencies.
import { spawnSync, spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { ROOT } from "./facts.mjs";

export { ROOT };
export const isLinux = os.platform() === "linux";
export const isMac = os.platform() === "darwin";

/** Run a bash command and return { code, signal, stdout, stderr }. Never throws on a non-zero exit. */
export function run(command, { cwd = ROOT, env = {}, input, timeout = 20000 } = {}) {
  const r = spawnSync("bash", ["-c", command], {
    cwd, input, timeout, encoding: "utf8", env: { ...process.env, ...env },
  });
  return { code: r.status, signal: r.signal, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

/** Start a long-running command in the background. Returns the child process. */
export function start(command, { cwd = ROOT, env = {} } = {}) {
  return spawn("bash", ["-c", command], { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
}

/** The folder a challenge may write in: <repo>/sandbox/c<n>. Created if missing. */
export function sandbox(n) {
  const dir = path.join(ROOT, "sandbox", `c${n}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Refuse any path outside <repo>/sandbox. Call this before removing anything. */
export function guard(p) {
  const real = path.resolve(p);
  const box = path.join(ROOT, "sandbox") + path.sep;
  if (!real.startsWith(box)) throw new Error(`refusing to touch ${real}: it is outside ${box}`);
  return real;
}

/** Remove a path inside the sandbox, and only there. */
export function removeInSandbox(p) {
  fs.rmSync(guard(p), { recursive: true, force: true });
}

/** True when PID 1 is systemd (WSL2 with systemd on, a VM; usually not a Codespace or a container). */
export function hasSystemd() {
  if (!isLinux) return false;
  try {
    return fs.readFileSync("/proc/1/comm", "utf8").trim() === "systemd";
  } catch {
    return false;
  }
}

/** True when this machine is WSL. */
export function isWsl() {
  if (!isLinux) return false;
  try {
    return /microsoft/i.test(fs.readFileSync("/proc/version", "utf8"));
  } catch {
    return false;
  }
}

/** Why a test cannot run here, or null when it can. Use with t.skip(reason). */
export function needs({ linux = false, systemd = false } = {}) {
  if (linux && !isLinux) return "needs Linux: use WSL2, a virtual machine or a Codespace (see chapter 2.2)";
  if (systemd && !hasSystemd()) return "needs systemd: use WSL2 with systemd on, or a virtual machine (see chapter 8.4)";
  return null;
}

/** Resolve when something accepts connections on host:port, or reject after timeoutMs. */
export function waitForPort(port, host = "127.0.0.1", timeoutMs = 5000) {
  const until = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const s = net.connect(port, host, () => { s.end(); resolve(true); });
      s.on("error", () => {
        s.destroy();
        if (Date.now() > until) reject(new Error(`nothing listens on ${host}:${port}`));
        else setTimeout(tryOnce, 100);
      });
    };
    tryOnce();
  });
}

/** A free TCP port on 127.0.0.1. */
export function freePort() {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/**
 * The file a test should check: the learner's own file, or, when LNX_REFERENCE=1 is set
 * (the reference repository's own test run), the copy in the part's reference/ folder.
 */
export function pick(partDir, name) {
  return process.env.LNX_REFERENCE ? path.join(partDir, "reference", name) : path.join(partDir, name);
}
