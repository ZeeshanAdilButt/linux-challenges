// Challenge 12: the six small jobs of a new starter's first day, checked on a fresh copy.
// The test runs setup.sh check, which makes a new machine in sandbox/c12/check, then runs
// your missions.sh on it (reference/missions.sh when LNX_REFERENCE=1) and checks the result.
// Your own sandbox/c12/office is never touched. Nothing here needs sudo.
// Run: node --test challenges/challenge-12-find-your-way-around/part-1-six-small-jobs/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, pick, sandbox } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const missions = pick(here, "missions.sh");
const box = path.join(sandbox(12), "check");
const shop = path.join(box, "bookshop");
const desk = path.join(box, "desk");
const setup = run(`bash "${path.join(here, "setup.sh")}" check`);
const done = setup.code === 0 ? run(`bash "${missions}" check`) : null;
const real = (p) => { try { return fs.realpathSync(p); } catch { return null; } };
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null);
const lines = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean);
const rel = (p) => path.relative(process.cwd(), p);

test("setup.sh makes a fresh machine in sandbox/c12/check", () => {
  assert.equal(setup.code, 0, `setup.sh failed: ${setup.stderr.trim()}. Run it by hand: bash ${rel(path.join(here, "setup.sh"))}`);
  assert.ok(fs.existsSync(path.join(shop, "app/config/shop.conf")), "setup.sh did not make bookshop/app/config/shop.conf. Get a fresh setup.sh from the template; do not edit it.");
});

test("missions.sh runs without an error and needs no sudo", () => {
  assert.ok(done, "setup.sh failed, so missions.sh was not run. Fix the first test first.");
  assert.equal(done.code, 0, `missions.sh exited with ${done.code}: ${done.stderr.trim()}. Run it by hand on your own copy: bash ${rel(missions)}`);
  const code = fs.readFileSync(missions, "utf8").split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
  assert.doesNotMatch(code, /\bsudo\b/, "missions.sh uses sudo. Every file here is yours, so no mission needs it.");
});

test("mission 1: config-path.txt names the live shop.conf, and only it", () => {
  const text = read(path.join(desk, "config-path.txt"));
  assert.ok(text, "desk/config-path.txt is missing. Mission 1: find \"$shop\" -name shop.conf with a test for the last 7 days, and send it there with >.");
  const got = lines(text);
  assert.equal(got.length, 1, `config-path.txt has ${got.length} lines: ${got.join(", ")}. Two files are called shop.conf; add -mtime -7 so only the live one is left.`);
  assert.ok(got[0].startsWith("/"), `config-path.txt holds ${got[0]}, which is not a full path. Run find on "$shop", not on ., so the path starts with /.`);
  assert.equal(real(got[0]), real(path.join(shop, "app/config/shop.conf")), `config-path.txt names ${got[0]}. That is not the shop.conf changed in the last 7 days; the old site's copy is from 2024.`);
});

test("mission 2: big-files.txt lists every file over 5 MB, the hidden one too", () => {
  const text = read(path.join(desk, "big-files.txt"));
  assert.ok(text, "desk/big-files.txt is missing. Mission 2: find \"$shop\" -type f with a size test, sent there with >.");
  const got = new Set(lines(text).map(real));
  const want = ["old-site/backup.tar", "data/exports/stock-2025.csv", ".cache/thumbs.bin"].map((p) => real(path.join(shop, p)));
  assert.ok(!got.has(real(path.join(shop, "data/exports/stock-2024-small.csv"))), "big-files.txt holds stock-2024-small.csv, which is 2 MB. Check the number and the unit after -size: +5M.");
  assert.ok(got.has(want[2]), "big-files.txt misses .cache/thumbs.bin, a hidden file. A * in the shell skips names that start with a dot; give find the folder \"$shop\" itself.");
  assert.deepEqual([...got].sort(), want.sort(), `big-files.txt should hold exactly the three files over 5 MB. It holds: ${lines(text).join(", ")}`);
  writeFact("c12.p1.big_files_count", got.size);
});

test("mission 3: largest-order.txt names the biggest order", () => {
  const text = read(path.join(desk, "largest-order.txt"));
  assert.ok(text, "desk/largest-order.txt is missing. Mission 3: find the size option with ls --help | grep -i size.");
  const got = lines(text);
  assert.equal(got.length, 1, `largest-order.txt has ${got.length} lines. Keep only the first with head -1.`);
  assert.doesNotMatch(got[0], /[\/ ]/, `largest-order.txt holds "${got[0]}". Save only the file name, as plain ls prints it in a pipe, not a path or an ls -l line.`);
  const sizes = fs.readdirSync(path.join(shop, "data/orders")).map((n) => [n, fs.statSync(path.join(shop, "data/orders", n)).size]).sort((a, b) => b[1] - a[1]);
  if (got[0] === sizes[sizes.length - 1][0]) assert.fail(`${got[0]} is the smallest order. The size option puts the biggest first; -r turns it round.`);
  if (got[0] === "order-1001.csv") assert.fail("order-1001.csv is first by name, which is how ls sorts with no option. Find the size option in ls --help.");
  assert.equal(got[0], sizes[0][0], `largest-order.txt names ${got[0]}, but the biggest order is another one. List the folder biggest first.`);
  writeFact("c12.p1.largest_order_bytes", sizes[0][1]);
});

test("mission 4: current is a symbolic link to releases/v2, and v1 is clean", () => {
  const link = path.join(shop, "app/current");
  const st = fs.lstatSync(link, { throwIfNoEntry: false });
  assert.ok(st, "app/current is gone. Run setup.sh again and use ln -s.");
  assert.ok(st.isSymbolicLink(), "app/current is now a real folder or file, not a symbolic link. Make it with ln -s, never with cp.");
  assert.equal(fs.lstatSync(path.join(shop, "app/releases/v1/v2"), { throwIfNoEntry: false }), undefined, "There is a link called v2 inside releases/v1: ln followed current into v1. Add -n, so ln treats current as the link itself.");
  assert.ok(real(link), `app/current points at ${fs.readlinkSync(link)}, which does not exist. A relative target is read from the folder app, so write releases/v2.`);
  assert.equal(real(link), real(path.join(shop, "app/releases/v2")), `app/current points at ${fs.readlinkSync(link)}, not releases/v2. Move it with ln -sfn.`);
  const r = run(`"${path.join(link, "run.sh")}"`);
  assert.equal(r.stdout.trim(), "bookshop v2", `current/run.sh printed "${r.stdout.trim()}". It should print bookshop v2.`);
});

test("mission 5: desk/shop.conf is a hard link to the live shop.conf", () => {
  const name = path.join(desk, "shop.conf");
  const st = fs.lstatSync(name, { throwIfNoEntry: false });
  assert.ok(st, "desk/shop.conf is missing. Mission 5: ln, the live shop.conf, then \"$desk/shop.conf\".");
  assert.ok(!st.isSymbolicLink(), "desk/shop.conf is a symbolic link. This mission asks for a hard link, the same inode: use ln without -s.");
  const live = fs.statSync(path.join(shop, "app/config/shop.conf"));
  if (st.ino === fs.statSync(path.join(shop, "old-site/shop.conf")).ino) assert.fail("desk/shop.conf is a hard link to the old site's copy. Link the live file from mission 1.");
  assert.equal(st.ino, live.ino, "desk/shop.conf has its own inode, so it is a copy and will drift apart. Use ln, not cp, and check with ls -i.");
  writeFact("c12.p1.config_links_count", live.nlink);
});

test("mission 6: orders.tar.gz holds orders/ and its five files, and the folder stays", () => {
  const archive = path.join(desk, "orders.tar.gz");
  assert.ok(fs.existsSync(archive), "desk/orders.tar.gz is missing. If you see a file called z, f took the letter z as the name: put f last, -czf.");
  const head = fs.readFileSync(archive).subarray(0, 2);
  assert.ok(head[0] === 0x1f && head[1] === 0x8b, "orders.tar.gz is not compressed with gzip. The letter z asks tar for gzip.");
  const r = run(`tar -tzf "${archive}"`);
  assert.equal(r.code, 0, `tar -tzf could not read the archive: ${r.stderr.trim()}`);
  const names = lines(r.stdout).filter((n) => !path.basename(n).startsWith("._")).map((n) => n.replace(/\/$/, "")).sort();
  assert.ok(names.every((n) => n === "orders" || n.startsWith("orders/")), `Some names in the archive start with a longer path, such as ${names.find((n) => !n.startsWith("orders"))}. Use -C "$shop/data" and then only orders.`);
  const want = ["orders", ...fs.readdirSync(path.join(shop, "data/orders")).map((n) => `orders/${n}`)].sort();
  assert.deepEqual(names, want, "The archive does not hold exactly orders/ and its files.");
  assert.equal(fs.readdirSync(path.join(shop, "data/orders")).length, 5, "data/orders lost its files. Pack without --remove-files.");
  writeFact("c12.p1.archive_entries_count", names.length);
});
