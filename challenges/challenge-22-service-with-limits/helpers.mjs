// Helpers shared by the challenge 22 tests. No npm dependencies.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { run, ROOT } from "../../toolkit/sh.mjs";

export const UNIT = "lnx-c22-oven.service";

/** Read a drop-in file and return { sections, settings } with each setting's section. */
export function readDropIn(file) {
  const name = path.basename(file);
  assert.ok(fs.existsSync(file), `There is no ${name} in the part folder.`);
  const text = fs.readFileSync(file, "utf8");
  assert.ok(!text.includes("\r"), `${name} has Windows line endings; systemd reads them as part of the value.`);
  const todo = text.split("\n").find((l) => /TODO/.test(l));
  assert.equal(todo, undefined, `${name} still has a TODO: ${todo?.trim()}`);
  const settings = {};
  let section = null;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || line.startsWith(";")) continue;
    const head = line.match(/^\[(.+)\]$/);
    if (head) { section = head[1]; continue; }
    const i = line.indexOf("=");
    if (i > 0) settings[line.slice(0, i).trim()] = { value: line.slice(i + 1).trim(), section };
  }
  return settings;
}

/** Assert a setting is in [Service] with one of the given values. */
export function expectSetting(settings, key, values, why) {
  const s = settings[key];
  assert.ok(s, `There is no ${key}= line. ${why}`);
  assert.equal(s.section, "Service", `${key}= is ${s.section ? `in [${s.section}]` : "outside any section"}, so systemd ignores it. Put it under [Service].`);
  assert.ok(values.includes(s.value), `${key}=${s.value} is not right. ${why}`);
}

/** One property of the user unit, as systemd uses it now. */
export function show(prop) {
  const r = run(`systemctl --user show -p ${prop} --value ${UNIT}`);
  return r.stdout.trim();
}

/** The oven's journal lines, without time and host. */
export function journal() {
  return run(`journalctl --user -u ${UNIT} -o cat --no-pager`).stdout;
}

/** Read a key=value file a part script saved under sandbox/c22. */
export function readKv(rel, hint) {
  const file = path.join(ROOT, "sandbox", "c22", rel);
  assert.ok(fs.existsSync(file), `There is no sandbox/c22/${rel}. ${hint}`);
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0) values[line.slice(0, i)] = line.slice(i + 1).trim();
  }
  return values;
}
