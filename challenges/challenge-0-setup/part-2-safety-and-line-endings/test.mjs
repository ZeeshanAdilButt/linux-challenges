// Challenge 0, part 2: hello.sh has Unix line endings, runs, writes only inside the sandbox,
// and the sandbox is never committed.
// Run: node --test challenges/challenge-0-setup/part-2-safety-and-line-endings/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "hello.sh");

test("hello.sh has Unix line endings (no carriage return)", () => {
  const text = fs.readFileSync(script, "utf8");
  const crlf = (text.match(/\r/g) ?? []).length;
  assert.equal(crlf, 0, `hello.sh still has ${crlf} carriage returns. Check with: file hello.sh. Fix with: sed -i 's/\\r$//' hello.sh`);
  writeFact("c0.p2.line_endings_name", "LF");
});

test("hello.sh may be run as a program", () => {
  const mode = fs.statSync(script).mode;
  assert.ok(mode & 0o100, "hello.sh is not executable. Check with: ls -l hello.sh. Fix with: chmod u+x hello.sh");
});

test("hello.sh runs and writes its greeting into the sandbox", () => {
  const r = run(`"${script}"`);
  assert.equal(r.code, 0, `hello.sh exited with ${r.code}: ${r.stderr.trim()}`);
  const out = path.join(ROOT, "sandbox", "c0", "hello.txt");
  assert.ok(fs.existsSync(out), "sandbox/c0/hello.txt was not written");
  assert.match(fs.readFileSync(out, "utf8"), /^hello from \S+ on \S+/);
});

test("the sandbox is ignored by Git, so nothing in it is committed", () => {
  const r = run("git check-ignore -q sandbox/c0/hello.txt");
  assert.equal(r.code, 0, "sandbox/ is not in .gitignore. Do not remove that line.");
});
