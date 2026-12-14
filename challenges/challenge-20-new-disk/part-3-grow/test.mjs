// Challenge 20, part 3: disk C joins lnx-c20-vg, and the volume and its file system grow to 700M
// while mounted, with the photos and the UUID unchanged. The first test reads grow.sh and runs
// anywhere. The second reads sandbox/c20/evidence/p3.env, which grow.sh writes, so it needs Linux.
// Run: node --test challenges/challenge-20-new-disk/part-3-grow/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { evidence, scriptProblems, code } from "../evidence.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "grow.sh");
const RUN = "bash challenges/challenge-20-new-disk/part-3-grow/grow.sh";
const MiB = 1048576;

test("grow.sh adds disk C with vgextend and grows the file system with the volume", () => {
  const problems = scriptProblems(script);
  assert.equal(problems.length, 0, problems.join(" "));
  const text = code(script);
  assert.match(text, /vgextend\s+"\$vg"\s+"\$disk_c"/, 'grow.sh must add disk C to the group first: vgextend "$vg" "$disk_c"');
  assert.ok(/lvextend\s+-r\b/.test(text) || /resize2fs/.test(text), "grow.sh grows the volume but not its file system. Use lvextend -r, which runs resize2fs for ext4.");
  assert.match(text, /-L 700M/, "Grow the volume to 700M: -L 700M");
});

test("on your machine, the volume is 700M over two disks, df shows it, and the photos stay", (t) => {
  const why = needs({ linux: true });
  if (why) return t.skip(why);
  const e = evidence("p3.env");
  const before = evidence("p2.env");
  assert.ok(e, `There is no sandbox/c20/evidence/p3.env. Run part 2, then: ${RUN}`);
  assert.equal(e.pv_count, "2", `lnx-c20-vg has ${e.pv_count} physical volumes. Add disk C with pvcreate and vgextend.`);
  assert.equal(Number(e.lv_bytes), 700 * MiB, `lnx-c20-vg/data is ${Math.round(Number(e.lv_bytes) / MiB)} MiB, not 700. Read the lvextend error: Insufficient free space means disk C is not in the group.`);
  assert.ok(Number(e.fs_bytes) >= 600 * MiB, `df shows ${Math.round(Number(e.fs_bytes) / MiB)} MiB: the volume grew, its file system did not. Run sudo resize2fs /dev/lnx-c20-vg/data, and use lvextend -r next time.`);
  assert.equal(e.photos, "10", `${e.photos} photos are left on the volume; growing must lose nothing.`);
  if (before) assert.equal(e.fs_uuid, before.fs_uuid, "The file system has a new UUID, so it was made again, and the fstab line no longer matches. Grow it; never mkfs it again.");
  writeFact("c20.p3.lv_mb", Number(e.lv_bytes) / MiB);
  writeFact("c20.p3.fs_mb", Math.round(Number(e.fs_bytes) / MiB));
});
