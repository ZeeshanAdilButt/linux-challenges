// Challenge 20, part 1: the new disk gets a GPT table and one partition over the whole disk.
// The first test reads partition.sh and runs anywhere, macOS included. The second reads
// sandbox/c20/evidence/p1.env, which partition.sh writes at its end, so it needs Linux. No sudo.
// Run: node --test challenges/challenge-20-new-disk/part-1-partition/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { evidence, scriptProblems, code } from "../evidence.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "partition.sh");
const RUN = "bash challenges/challenge-20-new-disk/part-1-partition/partition.sh";

test("partition.sh makes a gpt table and one partition from 1MiB to 100%", () => {
  const problems = scriptProblems(script);
  assert.equal(problems.length, 0, problems.join(" "));
  const text = code(script);
  assert.doesNotMatch(text, /mklabel\s+msdos/, "partition.sh writes an msdos table, the old MBR kind. A new disk gets mklabel gpt.");
  assert.match(text, /mklabel\s+gpt/, "partition.sh must write a GPT table: parted -s DISK mklabel gpt");
  assert.match(text, /mkpart\s+\S+\s+1MiB\s+100%/, "The partition must run from 1MiB to 100%, the end of the disk: mkpart shop 1MiB 100%");
});

test("on your machine, disk B has a GPT table with one partition of about 511 MiB", (t) => {
  const why = needs({ linux: true });
  if (why) return t.skip(why);
  const e = evidence("p1.env");
  assert.ok(e, `There is no sandbox/c20/evidence/p1.env. Run setup.sh, then: ${RUN}`);
  assert.equal(e.pttype, "gpt", `Disk B has a ${e.pttype || "missing"} table. A new disk gets gpt. To start again: undo.sh, delete sandbox/c20/disk-b.img, setup.sh, then ${RUN}`);
  assert.equal(e.partitions, "1", `Disk B has ${e.partitions} partitions; it needs exactly one.`);
  assert.ok(Number(e.p1_bytes) >= 500_000_000, `Partition 1 is ${e.p1_bytes} bytes. It must fill the disk, about 511 MiB.`);
  assert.equal(e.disk_c_pttype, "", `Disk C has a ${e.disk_c_pttype} table, but it stays blank until part 3.`);
  writeFact("c20.p1.partition_mb", Math.round(Number(e.p1_bytes) / 1048576));
});
