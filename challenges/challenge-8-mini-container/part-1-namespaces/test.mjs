// Challenge 8, part 1: mini-container.sh starts a box with its own PID, UTS and mount
// namespaces: hostname lnx-c8-box, its program as PID 1, and its own /proc.
// The first test reads the script and runs anywhere. The others read what your own run of
// ./mini-container.sh saved in sandbox/c8/p1, so they need Linux. No test calls sudo.
// Run: node --test challenges/challenge-8-mini-container/part-1-namespaces/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, ROOT, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "mini-container.sh");
const out = path.join(ROOT, "sandbox", "c8", "p1");
const linux = needs({ linux: true });

/** Read a key=value file that probe.sh wrote. */
function readProbe(name) {
  const file = path.join(out, name);
  assert.ok(fs.existsSync(file), `There is no sandbox/c8/p1/${name}. Run ./mini-container.sh in the part folder first; it saves this file.`);
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0) values[line.slice(0, i)] = line.slice(i + 1).trim();
  }
  assert.ok(values.hostname, `sandbox/c8/p1/${name} is empty, so the last run stopped before probe.sh ran. Run ./mini-container.sh again and read the first error it prints.`);
  return values;
}

test("mini-container.sh is a bash script that asks unshare for the four namespace flags", () => {
  const text = fs.readFileSync(script, "utf8");
  assert.ok(text.startsWith("#!/usr/bin/env bash\n"), "The first line must be #!/usr/bin/env bash. Check with: head -1 mini-container.sh");
  assert.ok(!text.includes("\r"), "mini-container.sh has Windows line endings. Fix them as in challenge 0 part 2.");
  assert.ok(fs.statSync(script).mode & 0o100, "mini-container.sh is not executable. Fix with: chmod u+x mini-container.sh");
  const syntax = run(`bash -n "${script}"`);
  assert.equal(syntax.code, 0, `bash cannot read the script: ${syntax.stderr.trim()}`);
  const line = text.split("\n").find((l) => /^flags=\(/.test(l)) ?? "";
  const flags = (line.match(/^flags=\(([^)]*)\)/)?.[1] ?? "").split(/\s+/).filter(Boolean);
  for (const want of ["--pid", "--fork", "--uts", "--mount-proc"]) {
    assert.ok(flags.includes(want), `The flags line has no ${want}. It is: ${line.trim() || "(missing)"}. Chapter 15.2 shows what each flag does; unshare --help lists them.`);
  }
});

test("inside the box the hostname is lnx-c8-box, and your machine kept its own", (t) => {
  if (linux) return t.skip(linux);
  const box = readProbe("box.txt");
  const host = readProbe("host.txt");
  assert.equal(box.hostname, "lnx-c8-box", `The box says its hostname is ${box.hostname ?? "(nothing)"}. If the run stopped with 'refusing to set the hostname', add --uts to the flags.`);
  assert.notEqual(host.hostname, "lnx-c8-box", "Your machine's own hostname is lnx-c8-box. The box changed it, so it had no UTS namespace of its own. Set it back with: sudo hostname <your old name>");
  assert.notEqual(box.uts_ns, host.uts_ns, `The box and your machine share ${box.uts_ns}. Add --uts.`);
  writeFact("c8.p1.hostname_name", box.hostname);
});

test("the box's first program is PID 1, in a PID namespace of its own", (t) => {
  if (linux) return t.skip(linux);
  const box = readProbe("box.txt");
  const host = readProbe("host.txt");
  assert.notEqual(box.pid_ns, host.pid_ns, `The box and your machine share ${box.pid_ns}. Add --pid, together with --fork.`);
  assert.equal(box.pid, "1", `Inside the box, probe.sh had PID ${box.pid}. With --pid and --fork, the program unshare starts is PID 1.`);
  assert.notEqual(box.mnt_ns, host.mnt_ns, `The box and your machine share ${box.mnt_ns}. --mount-proc makes a mount namespace; or add --mount.`);
  writeFact("c8.p1.box_pid_number", Number(box.pid));
});

test("the box's own /proc lists only the box's processes", (t) => {
  if (linux) return t.skip(linux);
  const box = readProbe("box.txt");
  const host = readProbe("host.txt");
  const inside = Number(box.procs);
  assert.ok(inside >= 1 && inside < 10, `The box's /proc lists ${box.procs} processes, which are your machine's. Add --mount-proc, so the box gets a /proc of its own.`);
  assert.ok(Number(host.procs) > inside, `Your machine's /proc lists ${host.procs} processes and the box's ${box.procs}. The box should see fewer.`);
  writeFact("c8.p1.box_procs_count", inside);
  writeFact("c8.p1.host_procs_count", Number(host.procs));
});
