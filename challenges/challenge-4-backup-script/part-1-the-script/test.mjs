// Challenge 4, part 1: backup.sh runs in strict mode, makes a dated .tar.gz of SOURCE
// inside DEST, prints the archive path and exits 0.
// Run: node --test challenges/challenge-4-backup-script/part-1-the-script/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, sandbox, removeInSandbox, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "backup.sh");
const box = path.join(sandbox(4), "p1");

/** A fresh source folder with three small files, and an empty destination folder. */
function setUp() {
  removeInSandbox(box);
  const src = path.join(box, "notes");
  const dest = path.join(box, "backups");
  fs.mkdirSync(path.join(src, "2026"), { recursive: true });
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(src, "todo.txt"), "buy milk\n");
  fs.writeFileSync(path.join(src, "ideas.txt"), "a backup that fails loudly\n");
  fs.writeFileSync(path.join(src, "2026", "november.txt"), "challenge 4\n");
  return { src, dest };
}

test("backup.sh starts with #!/usr/bin/env bash and has Unix line endings", () => {
  const text = fs.readFileSync(script, "utf8");
  assert.ok(text.startsWith("#!/usr/bin/env bash\n"), "The first line must be #!/usr/bin/env bash. Check with: head -1 backup.sh");
  assert.ok(!text.includes("\r"), "backup.sh has Windows line endings. Check with: file backup.sh. Fix as in challenge 0 part 2.");
});

test("backup.sh may be run as a program", () => {
  assert.ok(fs.statSync(script).mode & 0o100, "backup.sh is not executable. Check with: ls -l backup.sh. Fix with: chmod u+x backup.sh");
});

test("backup.sh turns on strict mode before its first command", () => {
  const lines = fs.readFileSync(script, "utf8").split("\n").map((l) => l.trim());
  const code = lines.filter((l) => l !== "" && !l.startsWith("#"));
  assert.equal(code[0], "set -euo pipefail",
    "The first line of code (after the comments) must be: set -euo pipefail. Chapter 7.3 says what each letter does.");
});

test("a backup prints the archive path and exits 0", () => {
  const { src, dest } = setUp();
  const r = run(`"${script}" "${src}" "${dest}"`);
  assert.equal(r.code, 0, `backup.sh exited with ${r.code}. Its error output was: ${r.stderr.trim() || "(nothing)"}`);
  const printed = r.stdout.trim().split("\n").pop() ?? "";
  assert.match(printed, /backup-notes-\d{8}-\d{6}\.tar\.gz$/,
    `The last line printed must be the archive path, ending in backup-notes-YYYYmmdd-HHMMSS.tar.gz. It was: ${printed || "(nothing)"}. Print it with: echo "$archive"`);
  assert.ok(path.isAbsolute(printed), `Print the absolute path, starting with /. It was: ${printed}. Hint: dest_abs=$(cd "$dest" && pwd)`);
  assert.ok(fs.existsSync(printed), `backup.sh printed ${printed}, but there is no such file. Check that you print the same path you write.`);
  assert.equal(fs.realpathSync(path.dirname(printed)), fs.realpathSync(dest), `The archive must be inside DEST (${dest}), not in ${path.dirname(printed)}.`);
  assert.equal(r.stderr.trim(), "", `A good run prints nothing on stderr. It printed: ${r.stderr.trim()}`);
});

test("the archive holds every file of SOURCE under the folder name", () => {
  const { src, dest } = setUp();
  const r = run(`"${script}" "${src}" "${dest}"`);
  const archive = r.stdout.trim().split("\n").pop() ?? "";
  assert.ok(fs.existsSync(archive), "No archive to read. Make the previous test pass first.");
  const list = run(`tar -tzf "${archive}"`);
  assert.equal(list.code, 0, `tar cannot read the archive: ${list.stderr.trim()}. Is it a gzip file? Check with: file "${archive}"`);
  const files = list.stdout.split("\n").map((l) => l.replace(/\/$/, "")).filter(Boolean);
  for (const want of ["notes/todo.txt", "notes/ideas.txt", "notes/2026/november.txt"]) {
    assert.ok(files.includes(want), `The archive has no ${want}. It has: ${files.join(", ")}. Archive the folder by name with tar -C "$(dirname "$src_abs")" "$(basename "$src_abs")".`);
  }
  const fileCount = files.filter((f) => /\.txt$/.test(f)).length;
  writeFact("c4.p1.files_archived_count", fileCount);
  writeFact("c4.p1.archive_bytes", fs.statSync(archive).size);
  removeInSandbox(box);
});
