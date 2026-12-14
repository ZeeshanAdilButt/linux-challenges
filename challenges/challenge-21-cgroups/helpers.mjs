// Helpers shared by the challenge 21 tests. No npm dependencies.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { run, ROOT } from "../../toolkit/sh.mjs";

/** Read a key=value file that one of the part scripts saved under sandbox/c21. */
export function readKv(rel, hint) {
  const file = path.join(ROOT, "sandbox", "c21", rel);
  assert.ok(fs.existsSync(file), `There is no sandbox/c21/${rel}. ${hint}`);
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0) values[line.slice(0, i)] = line.slice(i + 1).trim();
  }
  return values;
}

/** The checks every part script must pass, on any machine: a bash script, executable, readable, no TODO. */
export function checkScript(file) {
  const name = path.basename(file);
  const text = fs.readFileSync(file, "utf8");
  assert.ok(text.startsWith("#!/usr/bin/env bash\n"), `The first line of ${name} must be #!/usr/bin/env bash.`);
  assert.ok(!text.includes("\r"), `${name} has Windows line endings. Fix them as in challenge 0 part 2.`);
  assert.ok(fs.statSync(file).mode & 0o100, `${name} is not executable. Fix with: chmod u+x ${name}`);
  const syntax = run(`bash -n "${file}"`);
  assert.equal(syntax.code, 0, `bash cannot read ${name}: ${syntax.stderr.trim()}`);
  const todo = text.split("\n").find((l) => /TODO/.test(l));
  assert.equal(todo, undefined, `${name} still has a TODO: ${todo?.trim()}`);
  // Code lines only, without comments, so a comment cannot pass a check.
  return text.split("\n").filter((l) => !/^\s*#/.test(l)).map((l) => l.replace(/\s#\s.*$/, "")).join("\n");
}
