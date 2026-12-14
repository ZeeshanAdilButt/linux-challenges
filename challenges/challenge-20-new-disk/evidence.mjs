// Read the evidence files the part scripts of challenge 20 write in sandbox/c20/evidence.
import fs from "node:fs";
import path from "node:path";
import { ROOT, run } from "../../toolkit/sh.mjs";

/** key=value lines of sandbox/c20/evidence/<name>, or null when the file is missing. */
export function evidence(name) {
  const file = path.join(ROOT, "sandbox", "c20", "evidence", name);
  if (!fs.existsSync(file)) return null;
  const out = {};
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0) out[line.slice(0, i)] = line.slice(i + 1).trim();
  }
  return out;
}

/** Common static checks on a part script: executable, readable by bash, no TODO left. */
export function scriptProblems(script) {
  const problems = [];
  if (!(fs.statSync(script).mode & 0o100)) problems.push(`${path.basename(script)} is not executable. Fix with: chmod u+x ${path.basename(script)}`);
  const syntax = run(`bash -n "${script}"`);
  if (syntax.code !== 0) problems.push(`bash cannot read the script: ${syntax.stderr.trim()}`);
  const todo = fs.readFileSync(script, "utf8").split("\n").filter((l) => /TODO/.test(l));
  if (todo.length) problems.push(`${path.basename(script)} still has a TODO: ${todo[0].trim()}`);
  return problems;
}

/** The script without its comment lines and trailing comments, for pattern checks. */
export function code(script) {
  return fs.readFileSync(script, "utf8").split("\n").filter((l) => !/^\s*#/.test(l)).map((l) => l.replace(/\s#\s.*$/, "")).join("\n");
}
