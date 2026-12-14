// Helpers shared by the three parts of challenge 5. No npm dependencies.
// Every command here talks to your own user's service manager (systemctl --user), never to the system's,
// and only about the one unit this challenge owns: lnx-c5-daftar.service.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick } from "../../toolkit/sh.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

export const UNIT = "lnx-c5-daftar.service";
export const UNIT_DIR = path.join(os.homedir(), ".config", "systemd", "user");
export const UNIT_FILE = path.join(UNIT_DIR, UNIT);
export const WANTS_LINK = path.join(UNIT_DIR, "default.target.wants", UNIT);
export const PART1 = path.join(here, "part-1-the-unit-file");
export const INSTALL = `mkdir -p ~/.config/systemd/user && cp challenges/challenge-5-a-service/part-1-the-unit-file/${UNIT} ~/.config/systemd/user/ && systemctl --user daemon-reload`;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The reference file holds the paths of the reference machine (user amina, Node.js from nvm).
// The reference run swaps them for this machine's paths before it installs the file.
const REF_NODE = "/home/amina/.nvm/versions/node/v24.24.0/bin/node";
const REF_REPO = "/home/amina/linux-challenges";

/** The text that should be installed: your part 1 file, or the reference with this machine's paths. */
export function expectedUnitText() {
  const text = fs.readFileSync(pick(PART1, UNIT), "utf8");
  if (!process.env.LNX_REFERENCE) return text;
  return text.split(REF_NODE).join(process.execPath).split(REF_REPO).join(ROOT);
}

/** Run systemctl --user with the given words. */
export function sc(words, timeout = 20000) {
  return run(`systemctl --user ${words}`, { timeout });
}

/** systemctl --user show for this unit, as { Property: value }. */
export function show(...props) {
  const r = sc(`show ${UNIT} ${props.map((p) => `-p ${p}`).join(" ")}`);
  const out = {};
  for (const line of r.stdout.split("\n")) {
    const i = line.indexOf("=");
    if (i > 0) out[line.slice(0, i)] = line.slice(i + 1);
  }
  return out;
}

/** For the reference run only: install the reference unit and (re)start it, so the later checks have something to read. */
export async function installReferenceIfAsked() {
  if (!process.env.LNX_REFERENCE) return;
  fs.mkdirSync(UNIT_DIR, { recursive: true });
  fs.writeFileSync(UNIT_FILE, expectedUnitText());
  sc("daemon-reload");
  const state = show("ActiveState").ActiveState;
  if (state !== "active") sc(`restart ${UNIT}`);
  await waitForHealth(unitPort(), 10000);
}

/** Seconds in a systemd time span such as 100ms, 2s, 1min 30s. */
export function seconds(span) {
  if (!span || span === "infinity") return Infinity;
  const units = { us: 1e-6, ms: 1e-3, s: 1, min: 60, h: 3600 };
  let total = 0;
  for (const m of span.matchAll(/(\d+(?:\.\d+)?)\s*(us|ms|s|min|h)/g)) total += Number(m[1]) * units[m[2]];
  return total;
}

/** The value of one variable in systemctl's Environment property, for example PORT. */
export function envValue(environment, name) {
  const m = (environment ?? "").match(new RegExp(`(?:^|\\s)${name}=(\\S+)`));
  return m ? m[1] : undefined;
}

/** GET or POST on 127.0.0.1. Resolves { status, body } or { error }. */
export function request(port, pathName, { method = "GET", body } = {}) {
  return new Promise((resolve) => {
    const req = http.request({ host: "127.0.0.1", port, path: pathName, method, timeout: 3000 }, (res) => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", (c) => { text += c; });
      res.on("end", () => resolve({ status: res.statusCode, body: text }));
    });
    req.on("timeout", () => req.destroy(new Error("timed out")));
    req.on("error", (err) => resolve({ error: err.code ?? err.message }));
    req.end(body);
  });
}

/** Wait until GET /health answers 200, up to ms. Returns true or false. */
export async function waitForHealth(port, ms) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if ((await request(port, "/health")).status === 200) return true;
    await sleep(200);
  }
  return false;
}

/** The port the unit gives daftar-api, from Environment=PORT=..., or 3000, daftar-api's default. */
export function unitPort() {
  return Number(envValue(show("Environment").Environment, "PORT") ?? 3000);
}

/** When this machine last started, in seconds since 1970, from the btime line of /proc/stat. */
export function bootTime() {
  const m = fs.readFileSync("/proc/stat", "utf8").match(/^btime (\d+)$/m);
  return m ? Number(m[1]) : NaN;
}
