// lnx-c21-hog.mjs: the nightly report job of challenge 21. Do not edit it.
// It waits 2 s, so a script can move it into a cgroup by its PID, and prints the cgroup it is in.
// Then it holds 10 MiB more every 200 ms. It stops by itself at 300 MiB, so it never takes the
// whole machine, and then writes sandbox/c21/hog-finished.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const MiB = 1024 * 1024;
const blocks = [];

function where() {
  try {
    return fs.readFileSync("/proc/self/cgroup", "utf8").trim().split("::").pop();
  } catch {
    return "none (this machine has no /proc)";
  }
}

setTimeout(() => {
  console.log(`report-hog runs in the cgroup ${where()}`);
  const timer = setInterval(() => {
    blocks.push(Buffer.alloc(10 * MiB, 1));
    console.log(`holding ${blocks.length * 10} MiB`);
    if (blocks.length >= 30) {
      clearInterval(timer);
      const box = path.join(root, "sandbox", "c21");
      fs.mkdirSync(box, { recursive: true });
      fs.writeFileSync(path.join(box, "hog-finished"), `${where()}\n`);
      console.log("reached 300 MiB and nothing stopped me");
    }
  }, 200);
}, Number(process.env.LNX_C21_WAIT_MS ?? 2000));
