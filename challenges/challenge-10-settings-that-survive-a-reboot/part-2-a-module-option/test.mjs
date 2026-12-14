// Challenge 10, part 2: /etc/modprobe.d/zz-lnx-c10.conf gives the dummy module the option
// numdummies=2, so every time dummy is loaded, now or after a reboot, it makes two network devices.
// The first test reads only your file, so it runs anywhere. The others need Linux: they ask
// modinfo and modprobe (a dry run, no sudo), and read /proc/modules and /sys/class/net.
// A test cannot restart your machine, so it checks the file, what modprobe would pass, and the
// devices the loaded module made. It never loads or removes a module and never calls sudo.
// Run: node --test challenges/challenge-10-settings-that-survive-a-reboot/part-2-a-module-option/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { needs, pick } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { sbin, notInContainer, settingLines } from "../c10.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const mine = pick(here, "zz-lnx-c10.conf");
const NAME = "zz-lnx-c10.conf";
const INSTALLED = `/etc/modprobe.d/${NAME}`;
const WANT = 2;
const why = needs({ linux: true }) ?? notInContainer();

test(`${NAME} has one line: options dummy numdummies=${WANT}`, () => {
  const lines = settingLines(fs.readFileSync(mine, "utf8"));
  assert.equal(lines.length, 1, `${NAME} has ${lines.length} setting lines. Keep one: options dummy numdummies=${WANT}`);
  const words = lines[0].split(/\s+/);
  assert.equal(words[0], "options", `The line starts with ${words[0]}. A module option line starts with the word options, then the module, then name=value (modprobe.d(5)).`);
  assert.equal(words[1], "dummy", `The line names the module ${words[1]}. This part sets an option of dummy.`);
  const [name, value] = (words[2] ?? "").split("=");
  assert.equal(name, "numdummies",
    `The option is called ${name || "(nothing)"}. dummy has no option of that name, so the kernel would ignore it and write unknown parameter in dmesg. List the real names with: modinfo -p dummy`);
  assert.equal(value, String(WANT), `numdummies is ${value ?? "(no value)"}. Set it to ${WANT}.`);
});

test("modinfo finds the dummy module and its numdummies option", (t) => {
  if (why) return t.skip(why);
  const r = sbin("modinfo -F parm dummy");
  assert.equal(r.code, 0,
    `modinfo dummy failed: ${r.stderr.trim()}. On WSL2, run wsl --update in PowerShell: WSL 2.5.1 and later ship the kernel's modules. On a VM, check uname -r and ls /lib/modules.`);
  assert.match(r.stdout, /^numdummies:/m, `modinfo -F parm dummy printed ${r.stdout.trim() || "nothing"}, with no numdummies. Is this the dummy network module? Read: modinfo dummy`);
});

test(`${INSTALLED} is installed and the same as your file`, (t) => {
  if (why) return t.skip(why);
  assert.ok(fs.existsSync(INSTALLED),
    `There is no ${INSTALLED}. Copy your file there: sudo cp challenges/challenge-10-settings-that-survive-a-reboot/part-2-a-module-option/${NAME} /etc/modprobe.d/ (README, step 5).`);
  assert.equal(fs.readFileSync(INSTALLED, "utf8").trim(), fs.readFileSync(mine, "utf8").trim(),
    `${INSTALLED} is not the same as the file you edited in this folder. Copy it again.`);
});

test(`modprobe would load dummy with numdummies=${WANT}`, (t) => {
  if (why) return t.skip(why);
  // --show-depends is a dry run: it prints the insmod line, with options, even when dummy is loaded.
  const r = sbin("modprobe --show-depends dummy");
  const out = r.stdout.trim();
  assert.ok(!/^builtin dummy/m.test(out),
    "This kernel has dummy built in, so modprobe.d options do not reach it. A built-in module takes options on the kernel command line, as dummy.numdummies=2 (chapter 14.4).");
  const insmod = out.split("\n").find((l) => l.startsWith("insmod ") && /\/dummy\.ko/.test(l)) ?? "";
  assert.ok(insmod !== "", `modprobe --show-depends dummy printed no insmod line for dummy: ${out || r.stderr.trim()}`);
  assert.match(insmod, new RegExp(`\\bnumdummies=${WANT}\\b`),
    `modprobe would run: ${insmod}. It does not pass numdummies=${WANT}, so it has not read your file. Check the name ends in .conf and sits in /etc/modprobe.d, and see what modprobe reads with: modprobe -c | grep dummy`);
  writeFact("c10.p2.option_text", `numdummies=${WANT}`);
});

test(`dummy is loaded and made ${WANT} devices, dummy0 and dummy1`, (t) => {
  if (why) return t.skip(why);
  const loaded = fs.readFileSync("/proc/modules", "utf8").split("\n").some((l) => l.startsWith("dummy "));
  assert.ok(loaded, "dummy is not loaded: lsmod | grep dummy prints nothing. Load it with: sudo modprobe dummy (README, step 7).");
  const devices = fs.readdirSync("/sys/class/net").filter((n) => /^dummy\d+$/.test(n)).sort();
  assert.equal(devices.length, WANT,
    `/sys/class/net has ${devices.length} dummy devices (${devices.join(", ") || "none"}). The option counts only when the module is loaded. If dummy was loaded before your file was there, unload and load it again: sudo modprobe -r dummy, then sudo modprobe dummy.`);
  writeFact("c10.p2.dummy_count", devices.length);
});
