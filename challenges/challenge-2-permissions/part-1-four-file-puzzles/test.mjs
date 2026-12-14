// Challenge 2, part 1: four permission puzzles, each fixed with the smallest change.
// Puzzles 1 to 3: the test makes a fresh copy in sandbox/c2/check, runs your fix.sh on it,
// and checks each mode. Puzzle 4 needs sudo, so the test checks your own sandbox/c2/puzzles/data
// after you have broken and fixed it by hand (Linux only). The test never calls sudo.
// Run: node --test challenges/challenge-2-permissions/part-1-four-file-puzzles/test.mjs
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, pick, needs, sandbox } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const fix = pick(here, "fix.sh");
const box = sandbox(2);
const check = path.join(box, "check");
const octal = (p) => (fs.statSync(p).mode & 0o777).toString(8).padStart(3, "0");
const bits = (p) => fs.statSync(p).mode & 0o777;

const setup = run(`bash "${path.join(here, "setup.sh")}" check`);
const fixed = setup.code === 0 ? run(`bash "${fix}" check`) : null;

// Leave the check copy removable: a folder without x cannot be emptied, even by its owner.
after(() => {
  const notes = path.join(check, "notes");
  if (fs.existsSync(notes)) fs.chmodSync(notes, 0o755);
});

test("setup.sh makes a fresh copy of the puzzles", () => {
  assert.equal(setup.code, 0, `setup.sh failed: ${setup.stderr.trim()}. Read its message, then run it by hand: bash ${path.relative(process.cwd(), path.join(here, "setup.sh"))}`);
  assert.match(setup.stdout, /made report\.sh\s+-rw-r--r--/, "setup.sh did not make report.sh with mode 644. Do not edit setup.sh; get a fresh copy from the template.");
  assert.match(setup.stdout, /puzzles ready/, "setup.sh stopped before the end. Run it by hand and read its last line.");
});

test("fix.sh runs without an error and uses neither sudo nor 777", () => {
  assert.ok(fixed, "setup.sh failed, so fix.sh was not run. Fix the first test first.");
  assert.equal(fixed.code, 0, `fix.sh exited with ${fixed.code}: ${fixed.stderr.trim()}. Run it by hand on your own copy: bash fix.sh`);
  const code = fs.readFileSync(fix, "utf8").split("\n").filter((line) => !/^\s*#/.test(line)).join("\n");
  assert.doesNotMatch(code, /\bsudo\b/, "fix.sh uses sudo. You own every file in puzzles 1 to 3, so you need no sudo to change them.");
  assert.doesNotMatch(code, /777/, "fix.sh uses 777. That lets every user change the file. Give only the bit that is missing.");
});

test("puzzle 1: report.sh runs, and only its owner gained a bit", () => {
  const file = path.join(check, "report.sh");
  const m = bits(file);
  assert.ok(m & 0o100, `report.sh is ${octal(file)}: its owner has no x, so ./report.sh says Permission denied. Check with: ls -l report.sh`);
  assert.equal(m & 0o022, 0, `report.sh is ${octal(file)}: group or others may change it now. Add only x for the owner (u+x).`);
  const r = run(`"${file}"`);
  assert.equal(r.code, 0, `./report.sh exited with ${r.code}: ${r.stderr.trim()}`);
  assert.match(r.stdout, /^report: the script runs/, "report.sh ran but printed something else. Do not edit the script, only its mode.");
  writeFact("c2.p1.script_mode_octal", octal(file));
});

test("puzzle 2: secrets.env is for its owner only", () => {
  const file = path.join(check, "secrets.env");
  const m = bits(file);
  assert.equal(m & 0o077, 0, `secrets.env is ${octal(file)}: group or others may still read it. Check with: ls -l secrets.env. The usual mode for a secret is 600.`);
  assert.ok(m & 0o400, `secrets.env is ${octal(file)}: now even its owner cannot read it, so the app cannot either. Give the owner r and w back.`);
  writeFact("c2.p1.secret_mode_octal", octal(file));
});

test("puzzle 3: you may enter notes and read today.txt", () => {
  const dir = path.join(check, "notes");
  const m = bits(dir);
  assert.ok((m & 0o700) === 0o700, `notes is ${octal(dir)}: its owner needs r, w and x on a folder. x on a folder means search: without it you cannot reach anything inside. Check with: ls -ld notes`);
  assert.equal(m & 0o022, 0, `notes is ${octal(dir)}: group or others may now add or delete files in it. Add only x for the owner.`);
  const r = run(`cat "${path.join(dir, "today.txt")}"`);
  assert.equal(r.code, 0, `cat notes/today.txt still fails: ${r.stderr.trim()}`);
  writeFact("c2.p1.folder_mode_octal", octal(dir));
});

test("fix.sh changed nothing else", () => {
  assert.equal(octal(check), "755", `the puzzles folder itself is now ${octal(check)}. Change only the three puzzle files, not the folder around them.`);
  for (const name of ["keep.txt", "save-note.sh", "notes/today.txt"]) {
    const file = path.join(check, name);
    if (name === "notes/today.txt" && !(bits(path.join(check, "notes")) & 0o100)) continue;
    assert.equal(octal(file), "644", `${name} is now ${octal(file)}, but it was not a puzzle. Did fix.sh use chmod -R or a wildcard? Name each file.`);
  }
});

function walk(p, out = []) {
  const st = fs.lstatSync(p);
  out.push({ p, st });
  if (st.isDirectory()) for (const e of fs.readdirSync(p)) walk(path.join(p, e), out);
  return out;
}

test("puzzle 4: the data folder belongs to you again, and to nobody else", (t) => {
  const why = needs({ linux: true });
  if (why) return t.skip(`${why}. On a Mac, read puzzle 4 in the README and the recorded run in results.md.`);
  if (process.env.LNX_REFERENCE) return t.skip("puzzle 4 is a sudo step on a live machine; the reference run is in results.md");
  const data = path.join(box, "puzzles", "data");
  assert.ok(fs.existsSync(data), "sandbox/c2/puzzles/data does not exist yet. Run setup.sh, then the sudo step in the README (step 7).");
  const me = process.getuid();
  let entries;
  try {
    entries = walk(data);
  } catch (e) {
    assert.fail(`cannot look inside sandbox/c2/puzzles/data (${e.code}). Check with: ls -ld sandbox/c2/puzzles/data`);
  }
  const notMine = entries.filter((e) => e.st.uid !== me).map((e) => path.relative(box, e.p));
  assert.deepEqual(notMine, [], `these still belong to another user: ${notMine.join(", ")}. Check with: ls -ld sandbox/c2/puzzles/data. Fix with: sudo chown -R "$USER": sandbox/c2/puzzles/data`);
  const open = entries.filter((e) => e.st.mode & 0o002).map((e) => path.relative(box, e.p));
  assert.deepEqual(open, [], `every user may write to: ${open.join(", ")}. Owning it is enough; take the w for others away (chmod o-w).`);
  const log = path.join(data, "notes.log");
  const lines = fs.existsSync(log) ? fs.readFileSync(log, "utf8").split("\n").filter(Boolean).length : 0;
  assert.ok(lines >= 2, `notes.log has ${lines} line(s). Save a note with sudo first (step 7), then one as yourself after the fix (step 10).`);
  writeFact("c2.p1.data_owner_name", run("id -un").stdout.trim());
  writeFact("c2.p1.notes_lines_count", lines);
});
