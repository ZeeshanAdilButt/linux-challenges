// busy.mjs: keep one or more cores busy for a while, then stop by itself. Challenge 7, part 3.
// Usage: node busy.mjs [SECONDS] [THREADS]   (default 60 s and 1 thread; at most 300 s and 4 threads)
// Watch it in top or ps (about 100% CPU for each thread), and watch the 1-minute load climb in uptime.
import { Worker } from "node:worker_threads";

const seconds = Math.min(Math.max(Number(process.argv[2] ?? 60) || 60, 1), 300);
const threads = Math.min(Math.max(Number(process.argv[3] ?? 1) || 1, 1), 4);
process.stdout.write(`busy.mjs ${process.pid} keeps ${threads} core(s) busy for ${seconds} s\n`);
const spin = `const until = Date.now() + ${seconds} * 1000; while (Date.now() < until) {}`;
// The main thread spins too, so THREADS cores are busy in all.
for (let i = 1; i < threads; i += 1) new Worker(spin, { eval: true });
const until = Date.now() + seconds * 1000;
while (Date.now() < until) { /* busy */ }
process.stdout.write(`busy.mjs ${process.pid} done\n`);
