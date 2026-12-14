// Helpers shared by the tests of challenge 6. No npm dependencies.
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import { spawn } from "node:child_process";
import { run, ROOT } from "../../toolkit/sh.mjs";

/** Read PORT and HOST from an env file the way start-api.sh does. Missing keys are undefined. */
export function readEnv(file) {
  const out = {};
  for (const raw of fs.readFileSync(file, "utf8").split("\n")) {
    const line = raw.replace(/\r$/, "");
    const m = /^(PORT|HOST)=(.*)$/.exec(line);
    if (m) out[m[1]] = m[2].replace(/["' ]/g, "");
  }
  if (out.HOST === "") delete out.HOST;
  return out;
}

/** True for an address that only this machine can use: 127.x.x.x, ::1 or the name localhost. */
export function isLoopback(address) {
  return /^127\./.test(address) || address === "::1" || address === "localhost";
}

/** The first IPv4 address of this machine that is not loopback, or null. */
export function lanAddress() {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list ?? []) {
      if (a.family === "IPv4" && !a.internal) return a.address;
    }
  }
  return null;
}

/** Every address of this machine, loopback included. */
export function ownAddresses() {
  return Object.values(os.networkInterfaces()).flat().filter(Boolean).map((a) => a.address);
}

/**
 * GET a URL and say what happened: { result: 'answered', status } or
 * { result: 'refused' | 'timeout' | 'error', code }. Never throws.
 */
export function probe(host, port, path = "/health", timeoutMs = 3000) {
  return new Promise((resolve) => {
    const started = Date.now();
    const req = http.get({ host, port, path, timeout: timeoutMs, agent: false }, (res) => {
      res.resume();
      res.on("end", () => resolve({ result: "answered", status: res.statusCode, ms: Date.now() - started }));
    });
    req.on("timeout", () => { req.destroy(); resolve({ result: "timeout", code: "ETIMEDOUT", ms: Date.now() - started }); });
    // After a timeout, destroy() also raises an error; the promise has already settled, so it is ignored.
    req.on("error", (err) => {
      resolve({ result: err.code === "ECONNREFUSED" ? "refused" : "error", code: err.code, ms: Date.now() - started });
    });
  });
}

/** True when something accepts a TCP connection on 127.0.0.1:port. */
export function held(port) {
  return new Promise((resolve) => {
    const s = net.connect(port, "127.0.0.1", () => { s.destroy(); resolve(true); });
    s.on("error", () => resolve(false));
  });
}

/** Who listens on a port: "PID 1234 (node something.mjs 3006)", from lsof, or ss on Linux, or null. */
export function holder(port) {
  let pid = run(`lsof -t -iTCP:${port} -sTCP:LISTEN 2>/dev/null | head -1`).stdout.trim();
  if (!pid) pid = run(`ss -Htlnp "sport = :${port}" 2>/dev/null | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2`).stdout.trim();
  if (!pid) return null;
  const cmd = run(`ps -o command= -p ${pid}`).stdout.trim();
  return `PID ${pid} (${cmd || "command not shown"})`;
}

/**
 * Start daftar-api in the foreground of this test with the given environment.
 * Resolves { child, started: true } once it prints "listening on", or { child, started: false, log } if it exits.
 */
export function startApi(env) {
  const clean = { ...process.env, DATA_DIR: `${ROOT}/sandbox/c6/data`, ...env };
  if (env.HOST === undefined) delete clean.HOST;
  const child = spawn(process.execPath, [`${ROOT}/daftar-api/server.mjs`], { cwd: ROOT, env: clean, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  return new Promise((resolve) => {
    const done = (value) => { clearTimeout(timer); resolve(value); };
    const timer = setTimeout(() => done({ child, started: false, log: log || "(it printed nothing in 5 seconds)" }), 5000);
    const read = (chunk) => {
      log += chunk;
      if (/listening on/.test(log)) done({ child, started: true, log });
    };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    child.on("exit", () => done({ child, started: false, log: log.trim() }));
  });
}

/** Stop a child process this test started, by its PID, and wait for it to end. */
export function stop(child) {
  return new Promise((resolve) => {
    if (!child || child.exitCode !== null || child.signalCode !== null) return resolve();
    child.on("exit", () => resolve());
    child.kill("SIGTERM");
  });
}
