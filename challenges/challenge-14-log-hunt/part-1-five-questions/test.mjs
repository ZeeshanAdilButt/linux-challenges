// Challenge 14: five questions for the Corner Books logs, checked on two fresh copies.
// The test runs setup.sh twice, sandbox/c14/check with the planted numbers of the README
// and sandbox/c14/check2 with other numbers, runs your hunt.sh on each (reference/hunt.sh
// when LNX_REFERENCE=1), and works out every right answer itself in JavaScript.
// Your own sandbox/c14/office is never touched. Nothing here needs sudo.
// Run: node --test challenges/challenge-14-log-hunt/part-1-five-questions/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { run, pick, sandbox } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const hunt = pick(here, "hunt.sh");
const base = sandbox(14);
const rel = (p) => path.relative(process.cwd(), p);
const copies = [["check", 1], ["check2", 2]].map(([name, variant]) => {
  const setup = run(`bash "${path.join(here, "setup.sh")}" ${name} ${variant}`);
  const box = path.join(base, name);
  const logs = path.join(box, "logs");
  const before = setup.code === 0 ? fs.readFileSync(path.join(logs, "app.log"), "utf8") : null;
  const done = setup.code === 0 ? run(`bash "${hunt}" ${name}`) : null;
  return { name, setup, done, box, logs, out: path.join(box, "hunt"), before };
});
const text = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null);
const word = (p) => (text(p) ?? "").trim().replace(/\s+/g, " ");
const linesOf = (s) => s.split("\n").filter(Boolean);
const accessLines = (logs) => [
  ...linesOf(fs.readFileSync(path.join(logs, "access.log"), "utf8")),
  ...linesOf(fs.readFileSync(path.join(logs, "access.log.1"), "utf8")),
  ...linesOf(zlib.gunzipSync(fs.readFileSync(path.join(logs, "access.log.2.gz"))).toString()),
  ...linesOf(zlib.gunzipSync(fs.readFileSync(path.join(logs, "access.log.3.gz"))).toString()),
];
function top(lines) {
  const count = new Map();
  for (const l of lines) { const f = l.split(" "); if (f[4] === "500") count.set(f[1], (count.get(f[1]) ?? 0) + 1); }
  return [...count].sort((a, b) => b[1] - a[1])[0];
}

test("setup.sh makes both copies, and hunt.sh runs on each without an error", () => {
  for (const c of copies) {
    assert.equal(c.setup.code, 0, `setup.sh ${c.name} failed: ${c.setup.stderr.trim()}. Do not edit setup.sh.`);
    assert.equal(c.done.code, 0, `hunt.sh exited with ${c.done.code} on sandbox/c14/${c.name}: ${c.done.stderr.trim()}. Run it by hand on your own copy: bash ${rel(hunt)}`);
  }
  const code = fs.readFileSync(hunt, "utf8").split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
  assert.doesNotMatch(code, /\bsudo\b/, "hunt.sh uses sudo. Every file here is yours.");
});

test("mission 1: errors.txt is the number of ERROR lines", () => {
  for (const c of copies) {
    const got = word(path.join(c.out, "errors.txt"));
    const app = linesOf(c.before ?? "");
    const want = app.filter((l) => l.includes("ERROR")).length;
    assert.ok(got, `hunt/errors.txt is missing in ${c.name}. Mission 1: grep -c on app.log, saved with >.`);
    if (Number(got) === app.filter((l) => /error/i.test(l)).length) assert.fail(`errors.txt says ${got}: that counts lines that say error in small letters too. Leave out -i.`);
    assert.equal(got, String(want), `errors.txt says ${got} in ${c.name}, but app.log has ${want} lines whose level is ERROR. grep matches case exactly.`);
    if (c.name === "check") writeFact("c14.p1.error_lines_count", want);
  }
});

test("mission 2: top-ip.txt is the address with the most 500s over four days", () => {
  for (const c of copies) {
    const got = word(path.join(c.out, "top-ip.txt"));
    const all = accessLines(c.logs);
    const [ip, n] = top(all);
    assert.ok(got, `hunt/top-ip.txt is missing in ${c.name}. Mission 2: read all four logs, keep status 500 with awk, count each address.`);
    assert.match(got, /^10\.0\.0\.\d+$/, `top-ip.txt holds "${got}". Keep only the address, with no count in front: awk '{print $2}' at the end.`);
    const today = top(linesOf(fs.readFileSync(path.join(c.logs, "access.log"), "utf8")))[0];
    const plain = top([...linesOf(fs.readFileSync(path.join(c.logs, "access.log"), "utf8")), ...linesOf(fs.readFileSync(path.join(c.logs, "access.log.1"), "utf8"))])[0];
    if (got === "10.0.0.30") assert.fail("10.0.0.30 had many requests that took 500 ms, not status 500. Test the fifth field with awk instead of grep 500.");
    if (got === today && got !== ip) assert.fail(`${got} is the top address for today only. Read access.log.1 and the two .gz files too.`);
    if (got === plain && got !== ip) assert.fail(`${got} counts only the two plain files. Add the .gz files with zcat, or gzip -dc on macOS.`);
    assert.equal(got, ip, `top-ip.txt says ${got} in ${c.name}, but ${ip} had the most status 500 lines (${n}).`);
    if (c.name === "check") writeFact("c14.p1.top_ip_errors_count", n);
  }
});

test("mission 3: slow-checkout.txt counts /checkout requests of 1000 ms or more", () => {
  for (const c of copies) {
    const got = word(path.join(c.out, "slow-checkout.txt"));
    const today = linesOf(fs.readFileSync(path.join(c.logs, "access.log"), "utf8")).map((l) => l.split(" "));
    const want = today.filter((f) => f[3] === "/checkout" && parseInt(f[5], 10) >= 1000).length;
    assert.ok(got, `hunt/slow-checkout.txt is missing in ${c.name}. Mission 3: awk with two tests, then wc -l.`);
    if (Number(got) === today.filter((f) => f[3].startsWith("/checkout") && parseInt(f[5], 10) >= 1000).length && Number(got) !== want) assert.fail(`slow-checkout.txt says ${got}: that includes /checkout/help. Test field 4 with $4 == "/checkout".`);
    if (Number(got) === today.filter((f) => f[3] === "/checkout" && parseInt(f[5], 10) > 1000).length && Number(got) !== want) assert.fail(`slow-checkout.txt says ${got}: > leaves out requests of exactly 1000 ms. Use >=.`);
    assert.equal(got, String(want), `slow-checkout.txt says ${got} in ${c.name}, but ${want} requests to /checkout took 1000 ms or more.`);
    if (c.name === "check") writeFact("c14.p1.slow_checkout_count", want);
  }
});

test("mission 4: app-for-vendor.log hides every address, and app.log is unchanged", () => {
  for (const c of copies) {
    const now = text(path.join(c.logs, "app.log"));
    assert.equal(now, c.before, "app.log changed. Did you use sed -i? Run setup.sh again, and send the output to a new file with >.");
    const got = text(path.join(c.out, "app-for-vendor.log"));
    assert.ok(got, `hunt/app-for-vendor.log is missing in ${c.name}. Mission 4: sed -E 's/PATTERN/[email]/g' app.log > the new file.`);
    if (got.includes("[email]") && got.includes("@")) assert.fail("Some lines still hold an address. Without g, s replaces only the first match in each line.");
    assert.ok(got.includes("[email]"), "app-for-vendor.log has no [email] in it, so the pattern matched nothing. Try it on one line with head -n 1 first.");
    assert.equal(got, c.before.replace(/[^ \n]+@[^ \n]+/g, "[email]"), "app-for-vendor.log differs from app.log in more than the addresses. Replace only the address itself.");
    if (c.name === "check") writeFact("c14.p1.hidden_addresses_count", (c.before.match(/@/g) ?? []).length);
  }
});

test("mission 5: restore holds only 2025-03/app.log, from the right archive", () => {
  for (const c of copies) {
    const restore = path.join(c.out, "restore");
    const file = path.join(restore, "2025-03", "app.log");
    if (fs.existsSync(path.join(c.logs, "2025-03"))) assert.fail("2025-03 landed in the logs folder, the folder hunt.sh works in. Add -C \"$hunt/restore\".");
    assert.ok(fs.existsSync(file), `hunt/restore/2025-03/app.log is missing in ${c.name}. List the archives with tar -tzf, then extract the one name with -C.`);
    const want = run(`tar -xzOf "${path.join(c.box, "archive", "logs-2025-q1.tar.gz")}" 2025-03/app.log`).stdout;
    assert.equal(fs.readFileSync(file, "utf8"), want, "restore/2025-03/app.log is not March's log from the archive.");
    const files = [];
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(path.join(d, e.name)) : files.push(e.name); };
    walk(restore);
    assert.equal(files.length, 1, `restore holds ${files.length} files. Give tar the member name 2025-03/app.log at the end, so it extracts only that.`);
  }
});
