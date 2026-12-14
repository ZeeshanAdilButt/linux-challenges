// Challenge 1, part 2: a stand-in for daftar-api on one busy night.
// It prints the two kinds of lines the real server prints, on two different streams:
//   standard output (1): one line per request, as in the access log
//     2026-11-14T19:52:10.402Z POST /note 500 2ms
//   standard error (2): one line for each note it could not save
//     cannot write note: ENOSPC sandbox/data/notes.log
// The real server prints the full path of notes.log; this stand-in prints a short one.
// It ends with exit code 1 when any note was lost, and 0 when none was.
//
// Run from the root of your repository:
//   node challenges/challenge-1-one-log/busy-night.mjs
// It reads nothing and writes nothing but its two streams. The same night every time.
// C1_SEED=N gives another night (the tests use it). C1_SEED=3 is a quiet night with no errors.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROUTES = [
  { method: "GET", path: "/health", weight: 40 },
  { method: "GET", path: "/", weight: 30 },
  { method: "POST", path: "/note", weight: 22 },
  { method: "GET", path: "/favicon.ico", weight: 8 },
];

/**
 * The night as a list of { fd, text } in the order they are printed, and the exit code.
 * fd 1 is standard output, fd 2 is standard error. Lines have no newline at the end.
 */
export function night(seed = 1) {
  const rand = rng(seed * 31 + 5);
  const requests = seed === 1 ? 1500 : 600 + seed * 50;
  const start = Date.parse("2026-11-14T19:30:00.000Z") + (seed === 1 ? 0 : seed * 60000);
  const span = 3600000;
  // Minutes after the start when each failure begins and ends. A quiet night (seed 3) has none.
  const quiet = seed === 3;
  const eacces = { from: 5, until: 20, rate: seed === 1 ? 0.5 : 0.3 + (seed % 5) * 0.05 };
  const enospc = { from: 20, until: 50, rate: seed === 1 ? 0.6 : 0.7 };
  const total = ROUTES.reduce((a, r) => a + r.weight, 0);
  const times = [];
  for (let i = 0; i < requests; i += 1) times.push(start + Math.floor(rand() * span));
  times.sort((a, b) => a - b);
  const events = [];
  let lost = 0;
  for (const t of times) {
    let x = rand() * total;
    let route = ROUTES[0];
    for (const r of ROUTES) {
      x -= r.weight;
      if (x < 0) { route = r; break; }
    }
    let status = route.path === "/favicon.ico" ? 404 : 200;
    let ms = route.path === "/" ? 2 + Math.floor(rand() * 24) : Math.floor(rand() * 3);
    if (route.path === "/note") {
      status = 201;
      ms = 3 + Math.floor(rand() * 38);
      const minute = (t - start) / 60000;
      const roll = rand();
      let code = null;
      if (!quiet && minute >= eacces.from && minute < eacces.until && roll < eacces.rate) code = "EACCES";
      if (!quiet && minute >= enospc.from && minute < enospc.until && roll < enospc.rate) code = "ENOSPC";
      if (code) {
        events.push({ fd: 2, text: `cannot write note: ${code} sandbox/data/notes.log` });
        status = 500;
        ms = 1 + Math.floor(rand() * 5);
        lost += 1;
      }
    }
    events.push({ fd: 1, text: `${new Date(t).toISOString()} ${route.method} ${route.path} ${status} ${ms}ms` });
  }
  return { events, code: lost > 0 ? 1 : 0 };
}

function isMain() {
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  const seed = Number(process.env.C1_SEED ?? 1);
  const { events, code } = night(Number.isInteger(seed) && seed > 0 ? seed : 1);
  // writeSync keeps the two streams in the order the lines happen, as the real server does.
  // When the reader goes away early (for example | head -3), stop quietly.
  try {
    for (const e of events) fs.writeSync(e.fd, e.text + "\n");
    process.exitCode = code;
  } catch (err) {
    if (err.code !== "EPIPE") throw err;
    process.exitCode = code;
  }
}
