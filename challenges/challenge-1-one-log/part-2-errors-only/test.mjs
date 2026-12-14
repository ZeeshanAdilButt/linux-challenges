// Challenge 1, part 2: each answer in errors.sh sends standard output and standard error
// where its question asks. The test runs every answer on two nights with other numbers,
// and works out the right files and the right screen in JavaScript from busy-night.mjs.
// Spaces are ignored, because GNU (Ubuntu) and BSD (macOS) wc and uniq pad numbers differently.
// Run: node --test challenges/challenge-1-one-log/part-2-errors-only/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, sandbox, pick, removeInSandbox } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { night } from "../busy-night.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "errors.sh");
const app = path.join(here, "..", "busy-night.mjs");
const out = path.join(sandbox(1), "p2-test");

function normal(text) {
  return text.split("\n").map((l) => l.trim().replace(/\s+/g, " ")).filter((l) => l !== "");
}

function expected(seed) {
  const n = night(seed);
  const errors = n.events.filter((e) => e.fd === 2).map((e) => e.text);
  const all = n.events.map((e) => e.text);
  const counts = new Map();
  for (const e of errors) {
    const code = e.split(" ")[3];
    counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  const byCode = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([c, k]) => `${k} ${c}`);
  return { errors, all, byCode, code: n.code };
}

/** Run one answer for one night in a fresh output folder. */
function answer(p, seed) {
  removeInSandbox(out);
  fs.mkdirSync(out, { recursive: true });
  const r = run(`bash "${script}" ${p}`, { env: { APP: app, OUT: out, C1_SEED: String(seed) } });
  const file = (name) => {
    const f = path.join(out, name);
    return fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").filter((l) => l !== "") : null;
  };
  return { ...r, screen: normal(r.stdout + "\n" + r.stderr), stdoutLines: normal(r.stdout), file };
}

function notTodo(p, r) {
  if (/TODO/.test(r.stdout)) assert.fail(`${p} is still a TODO in errors.sh. Write one line that runs node "$APP".`);
}

function screenEmpty(p, r, hint) {
  if (r.screen.length === 0) return;
  const first = r.screen[0];
  const kind = first.startsWith("cannot write note") ? "error lines (standard error)" : "request lines (standard output)";
  assert.fail(`${p} let ${r.screen.length} lines reach the screen, starting with ${kind}:\n  ${first}\n${hint}`);
}

for (const seed of [1, 2]) {
  const want = expected(seed);

  test(`p1, night ${seed}: only the errors go into errors.txt`, () => {
    const r = answer("p1", seed);
    notTodo("p1", r);
    screenEmpty("p1", r, "Send standard error to the file with 2> and standard output to /dev/null with >.");
    const got = r.file("errors.txt");
    assert.ok(got, `p1 did not write "$OUT/errors.txt". Use 2> "$OUT/errors.txt".`);
    assert.deepEqual(got, want.errors, `errors.txt holds ${got.length} lines, but the night had ${want.errors.length} error lines. Its first line is: ${got[0] ?? "(empty)"}. > saves standard output; 2> saves standard error.`);
    if (seed === 1) writeFact("c1.p2.error_lines_count", got.length);
  });

  test(`p2, night ${seed}: both streams go into all.txt, in order`, () => {
    const r = answer("p2", seed);
    notTodo("p2", r);
    screenEmpty("p2", r, "The shell reads redirects left to right. 2>&1 points stream 2 where stream 1 points at that moment, so write > \"$OUT/all.txt\" first and 2>&1 after it.");
    const got = r.file("all.txt");
    assert.ok(got, `p2 did not write "$OUT/all.txt".`);
    assert.equal(got.length, want.all.length, `all.txt holds ${got.length} lines; the night printed ${want.all.length} (${want.errors.length} of them errors).`);
    assert.deepEqual(got, want.all, "all.txt has every line but not in the order they happened. Use one file for both streams with > file 2>&1, not two redirects to the same name.");
  });

  test(`p3, night ${seed}: errors counted by code, most first`, () => {
    const r = answer("p3", seed);
    notTodo("p3", r);
    assert.equal(r.stderr.trim(), "", `p3 let error lines reach the screen instead of the pipe. A pipe carries only standard output, so send stream 2 into it with 2>&1, then send stream 1 away with > /dev/null, in that order.`);
    assert.deepEqual(r.stdoutLines, want.byCode, `p3 printed:\n  ${r.stdoutLines.slice(0, 5).join("\n  ")}\nbut the right answer is:\n  ${want.byCode.join("\n  ")}\nThe code is the 4th word (cut -d' ' -f4). Then sort | uniq -c | sort -rn.`);
    if (seed === 1) for (const line of want.byCode) writeFact(`c1.p2.${line.split(" ")[1].toLowerCase()}_count`, Number(line.split(" ")[0]));
  });

  test(`p4, night ${seed}: tee keeps a copy and the count is printed`, () => {
    const r = answer("p4", seed);
    notTodo("p4", r);
    assert.equal(r.stderr.trim(), "", "p4 let error lines reach the screen. Send them into the pipe as in p3.");
    assert.deepEqual(r.stdoutLines, [String(want.errors.length)], `p4 printed ${r.stdoutLines.slice(0, 3).join(" | ")}, but there were ${want.errors.length} error lines. tee writes its input to the file and passes it on, so end with | wc -l.`);
    const copy = r.file("errors-copy.txt");
    assert.deepEqual(copy, want.errors, `errors-copy.txt should hold the ${want.errors.length} error lines. Put tee "$OUT/errors-copy.txt" between the app and wc -l.`);
  });
}

for (const seed of [1, 3]) {
  test(`p5, night ${seed}: the exit status is printed`, () => {
    const want = expected(seed);
    const r = answer("p5", seed);
    notTodo("p5", r);
    assert.equal(r.stderr.trim(), "", "p5 let error lines reach the screen. Send both streams away: > /dev/null 2>&1.");
    assert.deepEqual(r.stdoutLines, [String(want.code)], `p5 printed ${r.stdoutLines.slice(0, 3).join(" | ") || "nothing"}, but this night ended with exit status ${want.code}. $? holds the status of the last command; print it right after the app, with echo "$?".`);
    if (seed === 1) writeFact("c1.p2.app_exit_code", want.code);
  });
}

test("clean up the test folder", () => {
  removeInSandbox(out);
});
