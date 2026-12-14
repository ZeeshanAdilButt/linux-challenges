// Challenge 4, part 2: backup.sh (the one in part 1) fails loudly in six cases.
// Every failure exits non-zero, says what went wrong on stderr, prints nothing on stdout
// and leaves no archive behind. A folder name with spaces must work.
// Run: node --test challenges/challenge-4-backup-script/part-2-failure-cases/test.mjs
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, sandbox, removeInSandbox, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(path.join(here, "..", "part-1-the-script"), "backup.sh");
const box = path.join(sandbox(4), "p2");
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
const rootSkip = isRoot ? "running as root, which may read and write any file, so this case cannot fail here. Run the tests as your own user." : false;

/** A fresh case folder with a source of two files and an empty destination. */
function setUp(name, { source = "notes" } = {}) {
  const dir = path.join(box, name);
  removeInSandbox(dir);
  const src = path.join(dir, source);
  const dest = path.join(dir, "backups");
  fs.mkdirSync(src, { recursive: true });
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(src, "todo.txt"), "buy milk\n");
  fs.writeFileSync(path.join(src, "ideas.txt"), "fail loudly\n");
  return { dir, src, dest };
}

/** Run backup.sh from inside the case folder, so an archive written in the wrong place is found. */
function backup(args, cwd) {
  return run(`"${script}" ${args}`, { cwd });
}

/** Archives anywhere in the case folder, including half-written ones. */
function archivesIn(dir) {
  const found = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        try { walk(p); } catch { /* a folder we made unreadable */ }
      } else if (/\.tar\.gz/.test(e.name)) found.push(path.relative(dir, p));
    }
  };
  walk(dir);
  return found;
}

/** The checks every failure case shares. */
function assertLoudFailure(r, dir, { mentions, caseName }) {
  assert.notEqual(r.code, 0, `${caseName}: backup.sh exited 0, so cron and any caller think it worked. Check this case before the tar line and call exit 1.`);
  assert.equal(r.stdout.trim(), "", `${caseName}: a failure must print nothing on stdout, because stdout is where the archive path goes. It printed: ${r.stdout.trim()}`);
  assert.notEqual(r.stderr.trim(), "", `${caseName}: say what went wrong on stderr, for example: echo "backup.sh: source folder not found: $src" >&2`);
  if (mentions) {
    assert.ok(r.stderr.includes(mentions), `${caseName}: the message should name the folder (${mentions}) so the reader knows which one. It was: ${r.stderr.trim()}`);
  }
  const left = archivesIn(dir);
  assert.deepEqual(left, [], `${caseName}: an archive was left behind: ${left.join(", ")}. Check before you write, and remove a half-written file with trap.`);
}

test("1. no arguments: print a usage message and exit 2", () => {
  const { dir } = setUp("no-args");
  const r = backup("", dir);
  assert.equal(r.code, 2, `With no arguments, exit 2 (wrong usage). It exited ${r.code}. Check $# first: if [[ $# -ne 2 ]]; then usage; exit 2; fi`);
  assert.match(r.stderr, /usage/i, `Print a line starting with usage: on stderr. It printed: ${r.stderr.trim() || "(nothing)"}`);
  assertLoudFailure(r, dir, { caseName: "no arguments" });
  const one = backup(`"${path.join(dir, "notes")}"`, dir);
  assert.equal(one.code, 2, `With only one argument, exit 2 as well. It exited ${one.code}.`);
  writeFact("c4.p2.no_args_exit_code", r.code);
});

test("2. the source folder does not exist", () => {
  const { dir, dest } = setUp("no-source");
  const missing = path.join(dir, "notes-old");
  const r = backup(`"${missing}" "${dest}"`, dir);
  assertLoudFailure(r, dir, { mentions: missing, caseName: "source missing" });
  writeFact("c4.p2.source_missing_exit_code", r.code);
});

test("3. the destination folder is not writable", { skip: rootSkip }, () => {
  const { dir, src, dest } = setUp("dest-readonly");
  fs.chmodSync(dest, 0o555);
  try {
    const r = backup(`"${src}" "${dest}"`, dir);
    assertLoudFailure(r, dir, { mentions: dest, caseName: "destination not writable" });
    writeFact("c4.p2.dest_readonly_exit_code", r.code);
  } finally {
    fs.chmodSync(dest, 0o755);
  }
});

test("4. a folder name with spaces works and keeps its name", () => {
  const { dir, src, dest } = setUp("spaces", { source: "my notes" });
  const r = backup(`"${src}" "${dest}"`, dir);
  assert.equal(r.code, 0, `A source called "my notes" must back up. backup.sh exited ${r.code}: ${r.stderr.trim()}. Quote every variable: "$src", not $src.`);
  const archive = r.stdout.trim().split("\n").pop() ?? "";
  assert.ok(fs.existsSync(archive), `The printed path does not exist: ${archive || "(nothing)"}. A space split the name somewhere. Quote it.`);
  assert.match(path.basename(archive), /^backup-my notes-\d{8}-\d{6}\.tar\.gz$/, `The archive name should keep the space: backup-my notes-<date>-<time>.tar.gz. It was: ${path.basename(archive)}`);
  const list = run(`tar -tzf "${archive}"`).stdout;
  assert.ok(list.includes("my notes/todo.txt"), `The archive should hold my notes/todo.txt. It holds: ${list.trim()}`);
  writeFact("c4.p2.spaces_exit_code", r.code);
});

test("5. an empty source folder is a failure, not an empty backup", () => {
  const { dir, src, dest } = setUp("empty-source");
  for (const f of fs.readdirSync(src)) fs.rmSync(path.join(src, f));
  const r = backup(`"${src}" "${dest}"`, dir);
  assertLoudFailure(r, dir, { mentions: src, caseName: "empty source" });
  writeFact("c4.p2.empty_source_exit_code", r.code);
});

test("6. tar fails in the middle of the pipeline (a file it cannot read)", { skip: rootSkip }, () => {
  const { dir, src, dest } = setUp("tar-fails");
  const locked = path.join(src, "locked.txt");
  fs.writeFileSync(locked, "tar cannot read this\n");
  fs.chmodSync(locked, 0o000);
  try {
    const r = backup(`"${src}" "${dest}"`, dir);
    assertLoudFailure(r, dir, { caseName: "tar fails mid-pipeline" });
    writeFact("c4.p2.tar_fails_exit_code", r.code);
  } finally {
    fs.chmodSync(locked, 0o644);
  }
});

test("ShellCheck finds nothing to warn about", (t) => {
  const has = run("command -v shellcheck");
  if (has.code !== 0) {
    t.skip("shellcheck is not installed. On Ubuntu: sudo apt install shellcheck. On macOS it may be missing; paste the script into https://www.shellcheck.net instead.");
    return;
  }
  const r = run(`shellcheck "${script}"`);
  assert.equal(r.code, 0, `ShellCheck found problems. Fix each one it names, by its SC number:\n${r.stdout.trim()}`);
});

after(() => removeInSandbox(box));
