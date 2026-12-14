// Challenge 1: write one day of the daftar-api access log into the sandbox.
// The same seed always gives the same file, so your answers can be checked.
//
// Run from the root of your repository:
//   node challenges/challenge-1-one-log/make-log.mjs
// It writes sandbox/c1/access.log: 60000 lines, about 2.6 MB.
//
// Options (the tests use them; you do not need them):
//   --seed N    another day with other numbers (default 1)
//   --lines N   how many lines (default 60000)
//   --out FILE  where to write, inside sandbox/ only (default sandbox/c1/access.log)
//
// Each line has the format daftar-api uses (see daftar-api/server.mjs):
//   <iso time> <method> <path> <status> <ms>ms
//   2026-11-14T19:42:03.118Z POST /note 500 2ms
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, sandbox, guard } from "../../toolkit/sh.mjs";

// A small random number generator with a seed (mulberry32), so every run is the same.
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

// Requests per hour on a normal day: quiet at night, busier in the evening.
const HOUR_WEIGHTS = [2, 1.5, 1, 1, 1, 1.5, 2.5, 3.5, 4.5, 5, 5, 5.5, 6, 5.5, 5, 5, 5.5, 6.5, 8, 7, 6, 5, 4, 3];
const PEAK_WEIGHT = 16;

// What the requests ask for. The 404 paths are a browser icon, a typo and bots.
const ROUTES = [
  { method: "GET", path: "/health", weight: 40 },
  { method: "GET", path: "/", weight: 30 },
  { method: "POST", path: "/note", weight: 14 },
  { method: "GET", path: "/favicon.ico", weight: 6 },
  { method: "GET", path: "/notes", weight: 3 },
  { method: "GET", path: "/.env", weight: 1.5 },
  { method: "GET", path: "/wp-login.php", weight: 0.9 },
  { method: "GET", path: "/admin", weight: 0.6 },
];
const KNOWN = new Set(["/health", "/", "/note"]);

/** The hour with the most traffic for a seed: 19 for the default day, another hour for other seeds. */
export function peakHour(seed) {
  return seed === 1 ? 19 : (seed * 7 + 3) % 24;
}

/**
 * One day of access log lines, oldest first. Planted on purpose:
 * one busy hour (peakHour), a home page that gets slow in that hour,
 * and POST /note failing with 500 from minute 40 of that hour until minute 20 of the next.
 */
export function makeLog({ seed = 1, lines = 60000, day = "2026-11-14" } = {}) {
  const rand = rng(seed);
  const peak = peakHour(seed);
  const weights = HOUR_WEIGHTS.map((w, h) => (h === peak ? PEAK_WEIGHT : w));
  const sum = weights.reduce((a, b) => a + b, 0);
  const perHour = weights.map((w) => Math.floor((lines * w) / sum));
  perHour[peak] += lines - perHour.reduce((a, b) => a + b, 0);

  const totalRouteWeight = ROUTES.reduce((a, r) => a + r.weight, 0);
  const pickRoute = () => {
    let x = rand() * totalRouteWeight;
    for (const r of ROUTES) {
      x -= r.weight;
      if (x < 0) return r;
    }
    return ROUTES[0];
  };
  const start = Date.parse(`${day}T00:00:00.000Z`);
  const failFrom = start + peak * 3600000 + 40 * 60000;
  const failUntil = start + peak * 3600000 + 80 * 60000;

  const out = [];
  for (let h = 0; h < 24; h += 1) {
    const times = [];
    for (let i = 0; i < perHour[h]; i += 1) times.push(start + h * 3600000 + Math.floor(rand() * 3600000));
    times.sort((a, b) => a - b);
    for (const t of times) {
      const route = pickRoute();
      let status = KNOWN.has(route.path) ? 200 : 404;
      let ms = Math.floor(rand() * 3);
      if (route.path === "/") {
        ms = 2 + Math.floor(rand() * 24);
        if (h === peak && rand() < 0.4) ms = 300 + Math.floor(rand() ** 4 * 4700);
      }
      if (route.path === "/note") {
        status = 201;
        ms = 3 + Math.floor(rand() * 38);
        if (t >= failFrom && t < failUntil && rand() < 0.6) {
          status = 500;
          ms = 1 + Math.floor(rand() * 5);
        }
      }
      out.push(`${new Date(t).toISOString()} ${route.method} ${route.path} ${status} ${ms}ms`);
    }
  }
  return out;
}

/** Write the log to a file inside sandbox/ and return { file, lines, bytes }. */
export function writeLog(file, options = {}) {
  const target = guard(file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const lines = makeLog(options);
  const text = lines.join("\n") + "\n";
  fs.writeFileSync(target, text);
  return { file: target, lines: lines.length, bytes: Buffer.byteLength(text) };
}

function isMain() {
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  const args = process.argv.slice(2);
  const opt = (name, fallback) => {
    const i = args.indexOf(name);
    return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
  };
  const seed = Number(opt("--seed", "1"));
  const lines = Number(opt("--lines", "60000"));
  if (!Number.isInteger(seed) || !Number.isInteger(lines) || lines < 1) {
    console.error("usage: node challenges/challenge-1-one-log/make-log.mjs [--seed N] [--lines N] [--out sandbox/c1/FILE]");
    process.exit(2);
  }
  const file = path.resolve(ROOT, opt("--out", path.join(sandbox(1), "access.log")));
  const r = writeLog(file, { seed, lines });
  console.log(`wrote ${path.relative(ROOT, r.file)}: ${r.lines} lines, ${(r.bytes / 1e6).toFixed(1)} MB`);
}
