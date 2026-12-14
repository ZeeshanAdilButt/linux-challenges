// Challenge 19, part 1: what fills the shop folder. biggest.sh must name the hidden cache, and in
// your own sandbox/c19/shop the cache must be gone while every upload and order stays.
// The first two tests run anywhere, macOS included: they make a small shop of their own in
// sandbox/c19/test-p1. The last one reads what setup.sh made, and skips until you have run it.
// Run: node --test challenges/challenge-19-disk-filled-up/part-1-what-fills/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { freshDir } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "biggest.sh");
const shop = path.join(ROOT, "sandbox", "c19", "shop");

test("biggest.sh is executable, has no TODO left and bash can read it", () => {
  assert.ok(fs.statSync(script).mode & 0o100, "biggest.sh is not executable. Fix with: chmod u+x biggest.sh");
  const syntax = run(`bash -n "${script}"`);
  assert.equal(syntax.code, 0, `bash cannot read the script: ${syntax.stderr.trim()}`);
  const todo = fs.readFileSync(script, "utf8").split("\n").filter((l) => /TODO/.test(l));
  assert.equal(todo.length, 0, `biggest.sh still has a TODO: ${todo[0]?.trim()}`);
});

test("biggest.sh names the hidden folder that holds the most", () => {
  const dir = freshDir("test-p1");
  const s = path.join(dir, "shop");
  for (const d of ["uploads", "orders", "exports", ".thumbs-cache"]) fs.mkdirSync(path.join(s, d), { recursive: true });
  for (let i = 0; i < 3; i += 1) fs.writeFileSync(path.join(s, "uploads", `cake-${i}.jpg`), Buffer.alloc(51200, 1));
  fs.writeFileSync(path.join(s, "orders", "order-1.txt"), "order 1: 2 bread\n");
  fs.writeFileSync(path.join(s, "exports", "old.csv"), Buffer.alloc(1024 * 1024, 2));
  fs.writeFileSync(path.join(s, ".thumbs-cache", "batch-1.bin"), Buffer.alloc(3 * 1024 * 1024, 3));
  const r = run(`bash "${script}" "${s}"`);
  assert.equal(r.code, 0, `biggest.sh failed: ${r.stderr.trim()}`);
  const lines = r.stdout.trim().split("\n").filter(Boolean);
  assert.equal(lines.length, 1, `biggest.sh printed ${lines.length} lines; print one: the size and the path. It printed: ${r.stdout.trim()}`);
  const named = lines[0].trim().split(/\s+/).pop();
  assert.notEqual(named, s, "biggest.sh named the shop folder itself, the total line of du. Leave that line out.");
  assert.notEqual(path.basename(named), "exports", "biggest.sh named exports, 1 MiB, the biggest visible folder. A hidden folder holds 3 MiB: * never expands to names that start with a dot. Use du -h -d 1 FOLDER.");
  assert.equal(path.basename(named), ".thumbs-cache", `biggest.sh named ${named}. The biggest folder one level down is .thumbs-cache, 3 MiB.`);
});

test("in your sandbox/c19/shop the cache is gone, and the uploads and orders stay", (t) => {
  if (!fs.existsSync(shop)) return t.skip("run setup.sh first: bash challenges/challenge-19-disk-filled-up/setup.sh");
  const count = (d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => fs.statSync(path.join(d, f)).isFile()).length : 0);
  assert.equal(count(path.join(shop, "uploads")), 20, "sandbox/c19/shop/uploads does not hold its 20 photos. Those are the shop's real data: run setup.sh again, and remove only the folder biggest.sh names.");
  assert.equal(count(path.join(shop, "orders")), 5, "sandbox/c19/shop/orders does not hold its 5 orders. Run setup.sh again, and remove only the cache.");
  const du = run(`du -sk "${shop}"`).stdout.trim().split(/\s+/)[0];
  writeFact("c19.p1.shop_after_mb", Math.round(Number(du) / 1024));
  assert.ok(!fs.existsSync(path.join(shop, ".thumbs-cache")), `sandbox/c19/shop/.thumbs-cache is still there. Look inside with ls -A, then remove it with rm -r.`);
});
