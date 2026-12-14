// Challenge 10, part 1: fs.inotify.max_user_watches is 2097152 now, and a file in /etc/sysctl.d
// sets it again at every boot. The first test reads only your file, so it runs anywhere.
// The others read /etc/sysctl.d, the other sysctl folders and /proc/sys; they need Linux.
// A test cannot restart your machine, so it checks the file and the live value, which is
// what a reboot depends on. The test never calls sudo and never changes a setting.
// Run: node --test challenges/challenge-10-settings-that-survive-a-reboot/part-1-a-setting-for-good/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { needs, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { boxFile, notInContainer, settingLines } from "../c10.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const mine = pick(here, "90-lnx-c10.conf");
const NAME = "90-lnx-c10.conf";
const INSTALLED = `/etc/sysctl.d/${NAME}`;
const KEY = "fs.inotify.max_user_watches";
const PROC = "/proc/sys/fs/inotify/max_user_watches";
const WANT = 2097152;
const why = needs({ linux: true }) ?? notInContainer();

// sysctl.d(5): a slash or a dot may separate the parts of a name. Compare with dots.
const norm = (key) => key.trim().replace(/\//g, ".");

/** The key = value pairs in a sysctl.d file, in order. Lines that are not pairs are kept as bad. */
function pairs(text) {
  return settingLines(text).map((line) => {
    const at = line.indexOf("=");
    if (at < 0) return { line, bad: true };
    const key = norm(line.slice(0, at).replace(/^-/, ""));
    const value = line.slice(at + 1).trim();
    return { line, key, value, bad: /\s/.test(key) };
  });
}

test(`${NAME} sets ${KEY} = ${WANT} as one key = value line`, () => {
  const all = pairs(fs.readFileSync(mine, "utf8"));
  const bad = all.find((p) => p.bad);
  assert.ok(!bad,
    `This line is not a key = value pair: ${bad?.line}. A file in /etc/sysctl.d is not a script: it holds lines such as ${KEY} = ${WANT}, and systemd-sysctl writes each value into /proc/sys (sysctl.d(5)). Remove sysctl -w and keep only the name, =, and the number.`);
  const ours = all.filter((p) => p.key === KEY);
  assert.equal(ours.length, 1, `${NAME} sets ${KEY} ${ours.length} times. Keep exactly one line for it.`);
  assert.equal(ours[0].value, String(WANT), `${KEY} is set to ${ours[0].value}. Set it to ${WANT}.`);
});

test(`${INSTALLED} is installed and the same as your file`, (t) => {
  if (why) return t.skip(why);
  assert.ok(fs.existsSync(INSTALLED),
    `There is no ${INSTALLED}. Copy your file there: sudo cp challenges/challenge-10-settings-that-survive-a-reboot/part-1-a-setting-for-good/${NAME} /etc/sysctl.d/ (README, step 6).`);
  assert.equal(fs.readFileSync(INSTALLED, "utf8").trim(), fs.readFileSync(mine, "utf8").trim(),
    `${INSTALLED} is not the same as the file you edited in this folder. Copy it again, then run sudo sysctl --system.`);
});

test(`the running kernel says ${KEY} = ${WANT}`, (t) => {
  if (why) return t.skip(why);
  const live = Number(fs.readFileSync(PROC, "utf8").trim());
  assert.equal(live, WANT,
    `${PROC} says ${live}. The file only acts at boot or when sysctl reads it. Apply it now with: sudo sysctl --system, then read it with: sysctl ${KEY}. If it is still ${live}, a file read later sets it back (next test).`);
  writeFact("c10.p1.watches_count", live);
});

test(`no file read after ${NAME} sets ${KEY} to another value`, (t) => {
  if (why) return t.skip(why);
  // The folders systemd-sysctl and sysctl --system read, highest priority first (sysctl.d(5), sysctl(8)).
  const dirs = ["/etc/sysctl.d", "/run/sysctl.d", "/usr/local/lib/sysctl.d", "/usr/lib/sysctl.d", "/lib/sysctl.d"];
  const byName = new Map();
  for (const dir of dirs) {
    let names = [];
    try {
      names = fs.readdirSync(dir).filter((n) => n.endsWith(".conf"));
    } catch {
      continue;
    }
    for (const n of names) if (!byName.has(n)) byName.set(n, path.join(dir, n));
  }
  // Every file is sorted by its name, whatever its folder; /etc/sysctl.conf is read last by sysctl --system.
  const order = [...byName.keys()].sort().map((n) => byName.get(n));
  if (fs.existsSync("/etc/sysctl.conf")) order.push("/etc/sysctl.conf");
  assert.ok(order.includes(INSTALLED), `There is no ${INSTALLED} yet, so there is nothing to compare. Install it first (README, step 6).`);
  const after = order.slice(order.indexOf(INSTALLED) + 1);
  for (const file of after) {
    let text = "";
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const hit = pairs(text).find((p) => p.key === KEY && p.value !== String(WANT));
    assert.ok(!hit,
      `${file} is read after ${NAME} and says ${hit?.line}, so at boot it wins. Remove that line, or give your file a name that sorts after it.`);
  }
});

test("you saved the old value before you changed it, so you can undo it", (t) => {
  if (why) return t.skip(why);
  const old = boxFile("old-max-user-watches.txt");
  assert.ok(old !== null,
    "There is no sandbox/c10/old-max-user-watches.txt. The README's undo needs it. If you have not changed the value yet, run step 2 now. If you have, write the number you noted before you changed it into that file.");
  assert.match(old, /^\d+$/, `sandbox/c10/old-max-user-watches.txt holds ${old}, not one number. It should hold only what sysctl -n ${KEY} printed.`);
  writeFact("c10.p1.old_watches_count", Number(old));
});
