// lnx-c21-workers.mjs: the oven workers of challenge 21. Do not edit it.
// It waits 2 s, so a script can move it into a cgroup by its PID. Then it tries to start
// 40 workers (sleep 30), counts how many the kernel allowed, prints one line, and stops them all.
import { spawn } from "node:child_process";
import fs from "node:fs";

const TRIES = 40;

function where() {
  try {
    return fs.readFileSync("/proc/self/cgroup", "utf8").trim().split("::").pop();
  } catch {
    return "none (this machine has no /proc)";
  }
}

setTimeout(() => {
  console.log(`oven-workers runs in the cgroup ${where()}`);
  let started = 0;
  let refused = 0;
  let settled = 0;
  const kids = [];
  const finish = () => {
    settled += 1;
    if (settled < TRIES) return;
    console.log(refused ? `started ${started} workers, ${refused} refused` : `started ${started} workers, none refused`);
    for (const kid of kids) kid.kill();
  };
  for (let i = 0; i < TRIES; i += 1) {
    const kid = spawn("sleep", ["30"], { stdio: "ignore" });
    kid.on("spawn", () => { started += 1; kids.push(kid); finish(); });
    kid.on("error", (err) => {
      if (err.code === "EAGAIN") refused += 1;
      else console.error(`worker ${i}: ${err.message}`);
      finish();
    });
  }
}, Number(process.env.LNX_C21_WAIT_MS ?? 2000));
