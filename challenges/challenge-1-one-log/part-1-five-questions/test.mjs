// Challenge 1, part 1: each answer in answers.sh prints the right result for the access log,
// and for a second log with other numbers, so it must really read the file in $LOG.
// The right answers are worked out here in JavaScript, from the same files.
// GNU tools (Ubuntu) and BSD tools (macOS) pad numbers with different spaces, so spaces are ignored.
// Run: node --test challenges/challenge-1-one-log/part-1-five-questions/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, sandbox, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { writeLog } from "../make-log.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const answers = pick(here, "answers.sh");
const box = sandbox(1);
const mainLog = path.join(box, "access.log");
const checkLog = path.join(box, "check.log");

// The access log stays as you made it; the check log is written fresh on every run.
if (!fs.existsSync(mainLog)) writeLog(mainLog, { seed: 1, lines: 60000 });
writeLog(checkLog, { seed: 7, lines: 5000 });

function readLines(file) {
  return fs.readFileSync(file, "utf8").split("\n").filter((l) => l !== "");
}

/** Count values, most first; equal counts in byte order of the value. */
function top(values, n) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .slice(0, n)
    .map(([v, c]) => `${c} ${v}`);
}

/** The right answer to each question, as lines. */
const RIGHT = {
  q1: (lines) => [String(lines.length)],
  q2: (lines) => [String(lines.filter((l) => l.split(" ")[3] === "500").length)],
  q3: (lines) => top(lines.filter((l) => l.split(" ")[3] === "404").map((l) => l.split(" ")[2]), 3),
  q4: (lines) => top(lines.map((l) => l.slice(11, 13)), 1),
  q5: (lines) => [...lines].sort((a, b) => parseInt(b.split(" ")[4], 10) - parseInt(a.split(" ")[4], 10)).slice(0, 5),
};

const HINT = {
  q1: "Print only the number. wc -l with a file name also prints the name; wc -l < \"$LOG\" does not.",
  q2: "The status is field 4 when you split on spaces. Count only lines where field 4 is exactly 500.",
  q3: "Keep the 404 lines, take field 3, then sort | uniq -c | sort -rn | head -3. uniq only counts lines that are next to each other.",
  q4: "The hour is characters 12 and 13 of each line (cut -c12-13). Count them like the paths in q3, and keep the first line.",
  q5: "Sort the whole lines by field 5 as numbers, biggest first (sort -k5,5 -rn), then keep five. Without -n, 900ms sorts after 4961ms.",
};

/** Lines with spaces at the ends removed, runs of spaces made one, and empty lines dropped. */
function normal(text) {
  return text.split("\n").map((l) => l.trim().replace(/\s+/g, " ")).filter((l) => l !== "");
}

function ask(q, logFile) {
  const r = run(`bash "${answers}" ${q}`, { env: { LOG: logFile } });
  return { ...r, lines: normal(r.stdout) };
}

function checkAnswer(q) {
  const want = RIGHT[q](readLines(mainLog));
  const got = ask(q, mainLog);
  if (/TODO/.test(got.stdout)) assert.fail(`${q} is still a TODO in answers.sh. Write one pipeline that reads "$LOG". Hint: ${HINT[q]}`);
  if (got.stderr.trim()) assert.fail(`${q} printed an error: ${got.stderr.trim().split("\n")[0]}. Run ./answers.sh ${q} and read it.`);
  assert.deepEqual(got.lines, want, `${q} on sandbox/c1/access.log printed:\n  ${got.lines.join("\n  ")}\nbut the right answer is:\n  ${want.join("\n  ")}\nHint: ${HINT[q]}`);
  const want2 = RIGHT[q](readLines(checkLog));
  const got2 = ask(q, checkLog);
  assert.deepEqual(got2.lines, want2, `${q} is right for access.log but wrong for a second log with other numbers (sandbox/c1/check.log). Your pipeline must read the file in "$LOG", not a fixed file name or a number you typed.`);
  return want;
}

test("the access log is in place", () => {
  const lines = readLines(mainLog);
  assert.ok(lines.length > 0, "sandbox/c1/access.log is empty. Make it again: node challenges/challenge-1-one-log/make-log.mjs");
  const shape = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z (GET|POST) \S+ \d{3} \d+ms$/;
  const bad = lines.find((l) => !shape.test(l));
  assert.equal(bad, undefined, `A line in sandbox/c1/access.log has the wrong shape: ${bad}. Make the log again: node challenges/challenge-1-one-log/make-log.mjs`);
  writeFact("c1.p1.log_size_kb", Math.round(fs.statSync(mainLog).size / 1024));
});

test("q1: how many requests are in the log", () => {
  writeFact("c1.p1.requests_count", Number(checkAnswer("q1")[0]));
});

test("q2: how many requests ended with status 500", () => {
  writeFact("c1.p1.status_500_count", Number(checkAnswer("q2")[0]));
});

test("q3: the three paths that most often got 404", () => {
  writeFact("c1.p1.top_404_count", Number(checkAnswer("q3")[0].split(" ")[0]));
});

test("q4: the busiest hour of the day", () => {
  const [count, hour] = checkAnswer("q4")[0].split(" ");
  writeFact("c1.p1.busiest_hour_utc", Number(hour));
  writeFact("c1.p1.busiest_hour_requests_count", Number(count));
});

test("q5: the five slowest requests", () => {
  writeFact("c1.p1.slowest_ms", parseInt(checkAnswer("q5")[0].split(" ")[4], 10));
});
