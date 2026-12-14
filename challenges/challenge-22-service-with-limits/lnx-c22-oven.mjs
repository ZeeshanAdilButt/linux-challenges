// lnx-c22-oven.mjs: the oven controller of challenge 22. Do not edit it.
// It keeps one CPU busy, starts 30 helpers (sleep 3600) and prints how many the kernel allowed.
// On a big order, SIGUSR2, it holds 10 MiB more every 50 ms, up to 400 MiB.
import { spawn } from "node:child_process";

const MiB = 1024 * 1024;
const HELPERS = 30;
const blocks = [];
let grow = false;
let started = 0;
let refused = 0;
let settled = 0;
const helpers = [];

process.on("SIGUSR2", () => {
  grow = true;
  console.log("oven: big order received");
});

// A stop (SIGTERM) also stops the helpers. Under systemd the cgroup does that anyway.
process.on("SIGTERM", () => {
  for (const helper of helpers) helper.kill();
  process.exit(0);
});

function settle() {
  settled += 1;
  if (settled === HELPERS) console.log(`oven: ${started} helpers started, ${refused} refused`);
}
for (let i = 0; i < HELPERS; i += 1) {
  const helper = spawn("sleep", ["3600"], { stdio: "ignore" });
  helper.on("spawn", () => { started += 1; helpers.push(helper); settle(); });
  helper.on("error", (err) => {
    if (err.code === "EAGAIN") refused += 1;
    else console.log(`oven: helper ${i}: ${err.message}`);
    settle();
  });
}

// Bake: 50 ms of work, then let the event loop take signals, then bake again.
function bake() {
  const end = Date.now() + 50;
  while (Date.now() < end) { /* the oven is hot */ }
  if (grow && blocks.length < 40) {
    blocks.push(Buffer.alloc(10 * MiB, 1));
    console.log(`oven: holding ${blocks.length * 10} MiB`);
  }
  setImmediate(bake);
}
bake();
