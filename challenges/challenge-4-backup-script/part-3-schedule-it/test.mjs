// Challenge 4, part 3: crontab.txt holds one cron line that would run backup.sh at night
// with five valid fields, full paths, no bare % and both output streams appended to a log.
// The test only reads the file. It never installs a crontab.
// Run: node --test challenges/challenge-4-backup-script/part-3-schedule-it/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = pick(here, "crontab.txt");

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
// From crontab(5): minute 0-59, hour 0-23, day of month 1-31, month 1-12, day of week 0-7.
const FIELDS = [
  { name: "minute", min: 0, max: 59 },
  { name: "hour", min: 0, max: 23 },
  { name: "day of month", min: 1, max: 31 },
  { name: "month", min: 1, max: 12, names: MONTHS, base: 1 },
  { name: "day of week", min: 0, max: 7, names: DAYS, base: 0 },
];

/** The lines that are not blank, not comments and not NAME=value settings. */
function jobLines(text) {
  return text.split("\n").map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#") && !/^[A-Za-z_][A-Za-z0-9_]*\s*=/.test(l));
}

/** Why a cron field is wrong, or null when it is fine. */
function fieldProblem(text, { min, max, names, base }) {
  const value = (v) => {
    if (/^\d+$/.test(v)) return Number(v);
    const i = names ? names.indexOf(v.toLowerCase()) : -1;
    return i >= 0 ? i + base : NaN;
  };
  for (const part of text.split(",")) {
    const m = part.match(/^([^/]+)(?:\/(\d+))?$/);
    if (!m) return `${part} is not a value, a range or a step`;
    if (m[2] !== undefined && Number(m[2]) < 1) return `the step in ${part} must be 1 or more`;
    if (m[1] === "*") continue;
    const [a, b, extra] = m[1].split("-");
    if (extra !== undefined) return `${part} has two dashes`;
    const lo = value(a);
    const hi = b === undefined ? lo : value(b);
    if (Number.isNaN(lo) || Number.isNaN(hi)) return `${part} is not a number${names ? " or a name" : ""}`;
    if (lo < min || hi > max) return `${part} is outside ${min} to ${max}`;
    if (lo > hi) return `${part} goes backwards`;
  }
  return null;
}

/** Split a command into words the way sh would for plain words and quotes. */
function words(command) {
  const out = [];
  let cur = "";
  let quote = null;
  let started = false;
  for (const ch of command) {
    if (quote) {
      if (ch === quote) quote = null; else cur += ch;
    } else if (ch === "'" || ch === '"') {
      quote = ch; started = true;
    } else if (/\s/.test(ch)) {
      if (started || cur) { out.push(cur); cur = ""; started = false; }
    } else {
      cur += ch;
    }
  }
  if (started || cur) out.push(cur);
  return out;
}

function theLine() {
  const lines = jobLines(fs.readFileSync(file, "utf8"));
  assert.equal(lines.length, 1, `crontab.txt must hold exactly one job line (comments and NAME=value lines are fine). It holds ${lines.length}.`);
  const parts = lines[0].split(/\s+/);
  return { line: lines[0], fields: parts.slice(0, 5), command: lines[0].split(/\s+/).slice(5).join(" ") };
}

test("crontab.txt holds exactly one job line", () => {
  theLine();
  writeFact("c4.p3.job_lines_count", 1);
});

test("the five time fields are valid", () => {
  const { line, fields, command } = theLine();
  assert.ok(!line.startsWith("@"), "Use the five fields, not a shortcut such as @daily, so you can read every field. Chapter 7.5 shows them.");
  assert.ok(fields.length === 5 && command !== "", `A cron line is five fields and then a command. This line has ${fields.length} words before the command.`);
  fields.forEach((f, i) => {
    const problem = fieldProblem(f, FIELDS[i]);
    assert.equal(problem, null, `Field ${i + 1}, the ${FIELDS[i].name}, is wrong: ${problem}. Allowed: ${FIELDS[i].min} to ${FIELDS[i].max}.`);
  });
  writeFact("c4.p3.schedule_text", fields.join(" "));
});

test("the backup runs at a fixed minute, not every minute", () => {
  const { fields } = theLine();
  assert.ok(!fields[0].startsWith("*"), `The minute field is ${fields[0]}, so cron would start a backup every minute${fields[0] === "*" ? "" : " of the step"}. Pick one minute, for example 30.`);
  assert.ok(!fields[1].startsWith("*"), `The hour field is ${fields[1]}, so the backup runs every hour. This part asks for a nightly backup: pick one hour, for example 2.`);
});

test("the script and its two folders are full paths", () => {
  const { command } = theLine();
  const w = words(command.split(/\s(?:>>?|\d>)/)[0]);
  assert.ok(w.length >= 3, `The command should be the script, then SOURCE and DEST. It is: ${command}`);
  const [script, src, dest] = w;
  assert.ok(script.startsWith("/") && script.endsWith("backup.sh"),
    `The script must be a full path to backup.sh, starting with /. It is ${script}. cron does not start in the folder you tested from, so ./backup.sh is not found. Print yours with: realpath backup.sh`);
  for (const [label, p] of [["SOURCE", src], ["DEST", dest]]) {
    assert.ok(p.startsWith("/"), `${label} must be a full path starting with /. It is ${p}. A path with ~ or no / depends on where and how cron runs it.`);
  }
});

test("both output streams are added to a log file", () => {
  const { command } = theLine();
  const m = command.match(/(>>?)\s*(\S+)\s+2>&1\s*$/);
  assert.ok(m, `End the command with >> /full/path/to/backup.log 2>&1, so cron keeps what the script printed and its errors. The command ends: ${command.slice(-60)}`);
  assert.equal(m[1], ">>", "Use >> to add to the log. A single > replaces it every night, so you lose the history of earlier runs.");
  assert.ok(m[2].startsWith("/"), `The log must be a full path starting with /. It is ${m[2]}.`);
  writeFact("c4.p3.log_path_text", m[2]);
});

test("no bare % in the command", () => {
  const { command } = theLine();
  const bare = command.match(/(^|[^\\])%/);
  assert.equal(bare, null, "cron turns a % into a new line and cuts the command there (crontab(5)). Remove $(date +%F) from the line, or write \\% for each %. backup.sh already puts the date in the archive name.");
});
