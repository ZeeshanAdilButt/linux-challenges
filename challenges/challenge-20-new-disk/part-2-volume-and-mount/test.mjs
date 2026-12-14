// Challenge 20, part 2: a 300M LVM volume with ext4, mounted from an fstab line by UUID with nofail,
// with the 10 photos on it. The first test reads make-volume.sh and runs anywhere. The second reads
// sandbox/c20/evidence/p2.env, which make-volume.sh writes at its end, so it needs Linux. No sudo.
// Run: node --test challenges/challenge-20-new-disk/part-2-volume-and-mount/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { evidence, scriptProblems, code } from "../evidence.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "make-volume.sh");
const RUN = "bash challenges/challenge-20-new-disk/part-2-volume-and-mount/make-volume.sh";

test("make-volume.sh writes the fstab line with UUID= and nofail", () => {
  const problems = scriptProblems(script);
  assert.equal(problems.length, 0, problems.join(" "));
  const text = code(script);
  const line = text.split("\n").find((l) => /echo\s+"[^"]*\$mnt\s+ext4/.test(l) && /fstab"/.test(l));
  assert.ok(line, 'make-volume.sh must write one fstab line into "$box/fstab" with echo: WHAT $mnt ext4 OPTIONS 0 2');
  assert.match(line, /echo\s+"UUID=\$uuid\s/, `The line names the file system by a device path: ${line.trim()}. Device names follow the order disks are found; use UUID=$uuid.`);
  assert.match(line, /\snofail|,nofail/, `The line has no nofail: ${line.trim()}. Without it a missing disk stops the boot in emergency mode.`);
  assert.match(text, /lvcreate[^\n]*-L 300M/, "Keep lvcreate at -L 300M, so the group keeps free space.");
});

test("on your machine, the volume is 300M ext4, mounted by its UUID, with the 10 photos", (t) => {
  const why = needs({ linux: true });
  if (why) return t.skip(why);
  const e = evidence("p2.env");
  assert.ok(e, `There is no sandbox/c20/evidence/p2.env. Run part 1, then: ${RUN}`);
  assert.equal(Number(e.lv_bytes), 300 * 1048576, `lnx-c20-vg/data is ${e.lv_bytes} bytes, not 300 MiB.`);
  assert.equal(e.fstype, "ext4", `sandbox/c20/mnt/shop-data has ${e.fstype || "nothing"} mounted, not ext4. Read the mount -a -T error above the evidence line.`);
  assert.equal(e.label, "c20-data", `The file system label is ${e.label || "missing"}, not c20-data.`);
  assert.match(e.fstab ?? "", new RegExp(`^UUID=${e.fs_uuid}\\s`), `sandbox/c20/fstab says: ${e.fstab}. It must start with UUID=${e.fs_uuid}, the file system's own UUID.`);
  assert.match(e.fstab ?? "", /nofail/, `sandbox/c20/fstab has no nofail: ${e.fstab}`);
  assert.equal(e.mounted_uuid, e.fs_uuid, `The mounted file system has the UUID ${e.mounted_uuid}, not the volume's ${e.fs_uuid}.`);
  assert.equal(e.photos, "10", `${e.photos} photos are on the volume; copy all 10 from sandbox/c20/uploads.`);
  writeFact("c20.p2.lv_mb", Number(e.lv_bytes) / 1048576);
});
