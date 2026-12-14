// Challenge 7, part 1: make-tree.sh fills sandbox/c7/p1 with 200 MiB; biggest.sh must name
// the three biggest files and the folder that holds the most space. The test knows the truth
// because make-tree.sh writes fixed sizes.
// Run: node --test challenges/challenge-7-resources/part-1-what-fills-the-disk/test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "biggest.sh");
const maker = path.join(here, "make-tree.sh");
const box = path.join(ROOT, "sandbox", "c7", "p1");

// What make-tree.sh writes, in KiB: the truth the answers are checked against.
const BIGGEST = [
  [".cache/npm/_cacache/content-v2/big-1.tgz", 61440],
  ["logs/app.log", 40960],
  ["uploads/video.mp4", 30720],
];
const TOP_FOLDER = ".cache";

let made;
let answer;
let lines = [];

// A du line is a size, a tab and a path such as ./logs/app.log. Keep the path, without ./ .
const pathOf = (line) => line.split("\t").slice(1).join("\t").trim().replace(/^\.\//, "");

before(() => {
  made = run(`bash "${maker}"`, { timeout: 120000 });
  answer = run(`bash "${script}" "${box}"`, { timeout: 60000 });
  lines = answer.stdout.split("\n").filter((l) => l.trim() !== "");
});

test("make-tree.sh refuses to write when too little space would be left", () => {
  const r = run(`bash "${maker}"`, { env: { C7_KEEP_FREE_GB: "999999" } });
  assert.equal(r.code, 1, `With C7_KEEP_FREE_GB=999999 make-tree.sh should refuse and exit 1; it exited ${r.code}. Did someone change its free-space check?`);
  assert.match(r.stderr, /refusing to write/, "make-tree.sh should say why it refuses: refusing to write.");
});

test("make-tree.sh wrote about 200 MiB under sandbox/c7/p1", () => {
  assert.equal(made.code, 0, `make-tree.sh failed: ${made.stderr.trim()}. If it says refusing to write, free some disk first (chapter 11.2).`);
  const kb = Number(run(`du -sk "${box}"`).stdout.split(/\s+/)[0]);
  assert.ok(kb >= 200 * 1024 && kb < 220 * 1024, `du -sk says ${kb} KiB under sandbox/c7/p1; expected about 204800. Run make-tree.sh again and read its message.`);
  writeFact("c7.p1.total_mb", Math.round(kb / 1024));
});

test("biggest.sh prints four lines: three files, then one folder", () => {
  assert.equal(answer.code, 0, `biggest.sh exited ${answer.code}: ${answer.stderr.trim()}`);
  assert.equal(lines.length, 4, `biggest.sh printed ${lines.length} lines; it should print 4. It printed:\n${answer.stdout}`);
});

test("biggest.sh names the three biggest files, biggest first", () => {
  const got = lines.slice(0, 3).map(pathOf);
  const want = BIGGEST.map(([p]) => p);
  if (got.some((p) => p.includes("entry-") || p.includes("photo-"))) {
    assert.fail(`Your top three include ${got.join(", ")}: files of 800 or 900 KiB. sort -n read 900K as 900 and 60M as 60. Use sort -h, or sizes in kilobytes (du -k) with sort -n.`);
  }
  assert.deepEqual(got, want, `Expected ${want.join(", ")}, biggest first. Got ${got.join(", ") || "(nothing)"}. Check the sort and the order (-r for biggest first).`);
  writeFact("c7.p1.biggest_file_mb", BIGGEST[0][1] / 1024);
});

test("biggest.sh names the folder that holds the most space, hidden or not", () => {
  const got = pathOf(lines[3] ?? "");
  if (got === "logs") {
    assert.fail("You named logs. A folder whose name starts with a dot is hidden from *, so du -sh * never counted .cache. Try du -d 1 on the folder, or ls -a to see the hidden names.");
  }
  assert.equal(got, TOP_FOLDER, `Expected ${TOP_FOLDER}, got ${got || "(nothing)"}. Count every folder one level down with du -d 1 and sort the sizes.`);
  const kb = Number(run(`du -sk "${path.join(box, TOP_FOLDER)}"`).stdout.split(/\s+/)[0]);
  writeFact("c7.p1.top_folder_mb", Math.round(kb / 1024));
});
