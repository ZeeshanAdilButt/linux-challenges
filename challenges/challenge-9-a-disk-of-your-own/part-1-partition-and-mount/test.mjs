// Challenge 9, part 1: disk1.img is a 512 MiB disk on a loop device, with a GPT table and three
// partitions; partition 1 holds ext4 and is mounted by its UUID, partition 2 holds VFAT and is
// mounted by its label.
// The first test reads make-disk.sh and runs anywhere. The others read what your own run of
// ./make-disk.sh left: /sys/block, /proc/self/mountinfo and disk1.img itself (your own file, so
// no root is needed to read its partition table). They need Linux. No test calls sudo.
// Run: node --test challenges/challenge-9-a-disk-of-your-own/part-1-partition-and-mount/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { BOX, MNT, MiB, loopOf, kernelPartitions, readTable, readFs, mountAt } from "../state.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "make-disk.sh");
const img = path.join(BOX, "disk1.img");
const linux = needs({ linux: true });
const expected = [
  { name: "c9-ext4", start: 1 * MiB, bytes: 256 * MiB },
  { name: "c9-vfat", start: 257 * MiB, bytes: 192 * MiB },
  { name: "c9-swap", start: 449 * MiB },
];

function attachedLoop() {
  assert.ok(fs.existsSync(img), "There is no sandbox/c9/disk1.img. Run ./make-disk.sh in the part folder first.");
  const loop = loopOf(img);
  assert.ok(loop, "disk1.img is not attached to a loop device. Run ./make-disk.sh again; losetup -j sandbox/c9/disk1.img shows the link.");
  return loop;
}

test("make-disk.sh has no TODO left, writes GPT, and mounts by UUID and by label", () => {
  const text = fs.readFileSync(script, "utf8");
  assert.ok(fs.statSync(script).mode & 0o100, "make-disk.sh is not executable. Fix with: chmod u+x make-disk.sh");
  const syntax = run(`bash -n "${script}"`);
  assert.equal(syntax.code, 0, `bash cannot read the script: ${syntax.stderr.trim()}`);
  const todo = text.split("\n").filter((l) => /TODO/.test(l));
  assert.equal(todo.length, 0, `make-disk.sh still has a TODO: ${todo[0]?.trim()}`);
  assert.doesNotMatch(text, /\/dev\/(sd|vd|xvd|hd|nvme|mmcblk)/, "make-disk.sh names a real disk. Use only the loop device of disk1.img.");
  assert.doesNotMatch(text, /\/etc\/fstab/, "make-disk.sh must not touch /etc/fstab. Part 3 writes fstab lines to sandbox/c9/fstab.");
  assert.match(text, /mklabel gpt/, "Write a GPT partition table: parted -s \"$dev\" mklabel gpt ...");
  assert.doesNotMatch(text, /mklabel msdos/, "The script still writes an MBR (msdos) table. Use mklabel gpt.");
  assert.match(text, /mkfs\.vfat[^\n]*-n C9VFAT/, "Make the VFAT file system with its label: mkfs.vfat -n C9VFAT \"${dev}p2\"");
  assert.match(text, /mount[^\n]*UUID=/, "Mount partition 1 by its UUID: mount UUID=\"$uuid\" \"$mnt/ext4\"");
  assert.doesNotMatch(text, /mount "\$\{dev\}p1"/, "Partition 1 is still mounted by its device name. Loop numbers change; a UUID does not.");
});

test("disk1.img is a 512 MiB file, attached to a loop device", (t) => {
  if (linux) return t.skip(linux);
  const size = fs.statSync(img, { throwIfNoEntry: false })?.size;
  assert.equal(size, 512 * MiB, `sandbox/c9/disk1.img has ${size ?? "no"} bytes; it should be 536870912 (512 MiB). Remove it with undo.sh and cleanup.sh 9, then run ./make-disk.sh.`);
  const loop = attachedLoop();
  writeFact("c9.p1.disk_mb", size / MiB);
  assert.ok(loop.startsWith("loop"), `Unexpected device ${loop}.`);
});

test("disk1.img has a GPT table with c9-ext4, c9-vfat and c9-swap, and the kernel sees all three", (t) => {
  if (linux) return t.skip(linux);
  const table = readTable(img);
  assert.equal(table.type, "gpt", `disk1.img has a ${table.type} partition table, not GPT. Fix TODO 1, run undo.sh, then ./make-disk.sh again.`);
  assert.equal(table.partitions.length, 3, `The GPT table has ${table.partitions.length} partitions; it should have 3.`);
  expected.forEach((want, i) => {
    const got = table.partitions[i];
    assert.equal(got.name, want.name, `Partition ${i + 1} is named ${got.name || "(nothing)"}; it should be ${want.name}. parted -s takes the name after mkpart.`);
    assert.equal(got.start, want.start, `${want.name} starts at ${got.start / MiB} MiB; it should start at ${want.start / MiB} MiB.`);
    if (want.bytes) assert.equal(got.bytes, want.bytes, `${want.name} is ${got.bytes / MiB} MiB; it should be ${want.bytes / MiB} MiB.`);
  });
  const kernel = kernelPartitions(attachedLoop());
  assert.equal(kernel.length, 3, `The kernel sees ${kernel.length} partitions on the loop device. Attach with --partscan, or run sudo partprobe on it.`);
  writeFact("c9.p1.partitions_count", table.partitions.length);
  writeFact("c9.p1.ext4_mb", table.partitions[0].bytes / MiB);
  writeFact("c9.p1.swap_part_mb", Math.round(table.partitions[2].bytes / MiB));
});

test("partition 1 holds ext4 labelled c9-ext4, partition 2 holds VFAT labelled C9VFAT", (t) => {
  if (linux) return t.skip(linux);
  const [p1, p2] = readTable(img).partitions;
  assert.ok(p1 && p2, "disk1.img has fewer than two partitions. Fix TODO 1 first.");
  const ext4 = readFs(img, p1.start);
  assert.equal(ext4.type, "ext4", `Partition 1 holds ${ext4.type ?? "no file system"}. Run mkfs.ext4 -L c9-ext4 on it; if you just did, run sync and test again.`);
  assert.equal(ext4.label, "c9-ext4", `The ext4 label is ${ext4.label || "(none)"}; it should be c9-ext4 (mkfs.ext4 -L).`);
  const vfat = readFs(img, p2.start);
  assert.equal(vfat.type, "vfat", `Partition 2 holds ${vfat.type ?? "no file system"}. Fix TODO 3: mkfs.vfat -n C9VFAT on it.`);
  assert.equal(vfat.label, "C9VFAT", `The VFAT label is ${vfat.label || "(none)"}; it should be C9VFAT (mkfs.vfat -n).`);
  writeFact("c9.p1.ext4_uuid_id", ext4.uuid);
});

test("c9-ext4 is mounted on sandbox/c9/mnt/ext4 and C9VFAT on sandbox/c9/mnt/vfat, and you can write to both", (t) => {
  if (linux) return t.skip(linux);
  const parts = kernelPartitions(attachedLoop());
  for (const [i, folder, type] of [[0, "ext4", "ext4"], [1, "vfat", "vfat"]]) {
    const target = path.join(MNT, folder);
    const m = mountAt(target);
    assert.ok(m, `Nothing is mounted on sandbox/c9/mnt/${folder}. Run ./make-disk.sh again; findmnt sandbox/c9/mnt/${folder} shows the mount.`);
    assert.equal(m.dev, parts[i]?.dev, `sandbox/c9/mnt/${folder} holds ${m.source} (${m.fstype}), not partition ${i + 1} of disk1.img.`);
    assert.equal(m.fstype, type, `sandbox/c9/mnt/${folder} is mounted as ${m.fstype}, not ${type}.`);
    const hello = path.join(target, "hello.txt");
    assert.ok(fs.existsSync(hello), `There is no hello.txt on sandbox/c9/mnt/${folder}. The script writes it as you; check the owner with ls -ld sandbox/c9/mnt/${folder}.`);
  }
});
