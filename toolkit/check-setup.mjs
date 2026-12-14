// Checks the machine before the first challenge. Prints one line per check:
//   ok    the check passed
//   warn  the course works, but you may hit a limit later
//   FAIL  stop and fix this first
// It also saves a few facts (c0.p1.*) so challenge 0's test can read them.
// Usage: node toolkit/check-setup.mjs
import fs from "node:fs";
import os from "node:os";
import { run, isLinux, isMac, hasSystemd, isWsl, ROOT } from "./sh.mjs";
import { writeFact } from "./facts.mjs";

const lines = [];
let failed = 0;
const say = (level, name, detail) => {
  if (level === "FAIL") failed += 1;
  lines.push(`${level.padEnd(5)} ${name.padEnd(24)} ${detail}`);
};

// 1. The environment.
let environment = "other";
if (isLinux && isWsl()) environment = "wsl2";
else if (isLinux && process.env.CODESPACES === "true") environment = "codespace";
else if (isLinux) environment = "linux";
else if (isMac) environment = "macos";
writeFact("c0.p1.environment_name", environment);
if (environment === "other") say("FAIL", "Environment", `${os.platform()}: use WSL2, a Linux virtual machine, macOS or a Codespace (chapter 2.2)`);
else if (environment === "macos") say("warn", "Environment", "macOS. Modules 1 to 7 work here, except parts that need Linux users or /proc; modules 8 to 17 need WSL2, a VM or a Codespace.");
else say("ok", "Environment", environment);

// 2. The distribution.
if (isLinux) {
  const rel = fs.existsSync("/etc/os-release") ? fs.readFileSync("/etc/os-release", "utf8") : "";
  const pretty = /^PRETTY_NAME="?([^"\n]+)"?/m.exec(rel)?.[1] ?? "unknown";
  const ubuntu = /^ID=ubuntu$/m.test(rel);
  writeFact("c0.p1.distribution_name", pretty);
  say(ubuntu ? "ok" : "warn", "Distribution", ubuntu ? pretty : `${pretty}. The course is written for Ubuntu; most steps still work.`);
}

// 3. Node.js.
const major = Number(process.versions.node.split(".")[0]);
writeFact("c0.p1.node_major", major);
if (major < 22) say("FAIL", "Node.js", `v${process.versions.node}. Install Node.js 24 LTS (chapter 2.2).`);
else if (major < 24) say("warn", "Node.js", `v${process.versions.node}. Works; Node.js 24 LTS is what the course was written with.`);
else say("ok", "Node.js", `v${process.versions.node}`);

// 4. bash and git.
const bash = run("echo $BASH_VERSION").stdout.trim();
say(bash ? "ok" : "FAIL", "bash", bash || "not found");
const git = run("git --version").stdout.trim();
say(git ? "ok" : "FAIL", "Git", git || "not found: install Git (chapter 2.2)");

// 5. Free disk in this folder.
const df = run(`df -Pk "${ROOT}" | tail -1`).stdout.trim().split(/\s+/);
const freeGb = Math.round((Number(df[3]) / 1024 / 1024) * 10) / 10;
writeFact("c0.p1.disk_free_gb", freeGb);
if (!(freeGb >= 2)) say("FAIL", "Free disk (this folder)", `${freeGb} GB. Free at least 2 GB before you go on.`);
else if (freeGb < 5) say("warn", "Free disk (this folder)", `${freeGb} GB. 5 GB or more is better.`);
else say("ok", "Free disk (this folder)", `${freeGb} GB`);

// 6. Memory.
const memGb = Math.round((os.totalmem() / 1024 ** 3) * 10) / 10;
writeFact("c0.p1.memory_gb", memGb);
say(memGb < 1 ? "warn" : "ok", "Memory this system sees", `${memGb} GB`);

// 7. Things later modules need (warnings only).
if (isLinux) {
  say(hasSystemd() ? "ok" : "warn", "systemd", hasSystemd() ? "PID 1 is systemd" : "not running. Module 8 needs it: WSL2 with systemd on, or a VM.");
  const v2 = fs.existsSync("/sys/fs/cgroup/cgroup.controllers");
  say(v2 ? "ok" : "warn", "Cgroup version", v2 ? "v2" : "not v2. Module 15 needs cgroup v2.");
  const sudo = run("command -v sudo").code === 0;
  say(sudo ? "ok" : "warn", "sudo", sudo ? "present" : "missing. Modules 4, 8, 10 and 15 use it.");
}

// 8. Line endings of the course's own scripts.
const crlf = run(`grep -rlI $'\\r' --include='*.sh' toolkit challenges 2>/dev/null | grep -v part-2-safety-and-line-endings | head -3`).stdout.trim();
say(crlf ? "FAIL" : "ok", "Script line endings", crlf ? `Windows line endings in ${crlf.split("\n").join(", ")}. A Windows editor probably saved them: run sed -i 's/\\r$//' on each file, and set the editor to LF.` : "LF");

console.log(lines.join("\n"));
console.log(failed ? `\n${failed} hard check(s) failed. Fix the FAIL lines first.` : "\nAll hard checks passed.");
writeFact("c0.p1.fail_count", failed);
process.exitCode = failed ? 1 : 0;
