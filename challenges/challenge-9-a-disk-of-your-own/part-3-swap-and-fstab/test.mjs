// Challenge 9, part 3: a 64 MiB swap file with no holes and mode 600 and the swap partition of
// disk1.img are both on, and sandbox/c9/fstab names everything challenge 9 made, by UUID or label,
// with nofail, in a form findmnt --verify accepts and mount -a and swapon -a can use.
// The first test reads make-swap.sh and write-fstab.sh and runs anywhere. The others read
// /proc/swaps, /proc/self/mountinfo, your own files in sandbox/c9 and the output of findmnt, which
// needs no root to check a file. They need Linux. No test calls sudo.
// Run: node --test challenges/challenge-9-a-disk-of-your-own/part-3-swap-and-fstab/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import {
  BOX, MNT, MiB, loopOf, kernelPartitions, readTable, readFs, mountAt, swaps, dmByName, byUuid, readFstab,
} from "../state.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const makeSwap = pick(here, "make-swap.sh");
const writeFstab = pick(here, "write-fstab.sh");
const linux = needs({ linux: true });
const img = path.join(BOX, "disk1.img");
const swapfile = path.join(BOX, "swapfile");
const fstab = path.join(BOX, "fstab");

function readScript(file) {
  const name = path.basename(file);
  assert.ok(fs.statSync(file).mode & 0o100, `${name} is not executable. Fix with: chmod u+x ${name}`);
  const syntax = run(`bash -n "${file}"`);
  assert.equal(syntax.code, 0, `bash cannot read ${name}: ${syntax.stderr.trim()}`);
  const text = fs.readFileSync(file, "utf8");
  const todo = text.split("\n").filter((l) => /TODO/.test(l));
  assert.equal(todo.length, 0, `${name} still has a TODO: ${todo[0]?.trim()}`);
  assert.doesNotMatch(text, /(>|tee[^\n]*)\s*\/etc\/fstab/, `${name} writes to /etc/fstab. Write only sandbox/c9/fstab; the README shows how to copy lines into the real one.`);
  return text;
}

function diskPart(n) {
  const loop = loopOf(img);
  assert.ok(loop, "disk1.img is not attached to a loop device. Run part 1's ./make-disk.sh first.");
  const p = kernelPartitions(loop)[n - 1];
  assert.ok(p, `The kernel sees no partition ${n} on ${loop}. Run part 1 first.`);
  return { loop, ...p };
}

test("make-swap.sh writes the file in full with mode 600, and write-fstab.sh uses UUIDs and nofail", () => {
  const a = readScript(makeSwap);
  assert.match(a, /dd if=\/dev\/zero of="\$swapfile"/, "Write the swap file in full: dd if=/dev/zero of=\"$swapfile\" bs=1M count=64");
  assert.doesNotMatch(a, /truncate[^\n]*\$swapfile/, "truncate makes a file with holes, and swapon refuses it. Use dd.");
  assert.match(a, /chmod 600 "\$swapfile"/, "Give the swap file mode 600: chmod 600 \"$swapfile\"");
  assert.match(a, /mkswap[^\n]*"\$p3"/, "Write a swap header on the partition too: mkswap -L c9-swap \"$p3\"");
  assert.match(a, /swapon "\$p3"/, "Switch the swap partition on: swapon \"$p3\"");
  const b = readScript(writeFstab);
  const lines = b.split("\n").filter((l) => /^\s*echo "/.test(l) && !/^\s*echo "#/.test(l) && !/wrote/.test(l));
  assert.equal(lines.length, 5, `write-fstab.sh writes ${lines.length} fstab lines; it should write 5: ext4, vfat, the logical volume and two swap areas.`);
  for (const l of lines) {
    assert.doesNotMatch(l, /\$\{?disk\}?p|\/dev\/loop/, `This line names a loop device: ${l.trim()}. Loop numbers change; use UUID= or LABEL=.`);
    assert.match(l, /nofail/, `This line has no nofail: ${l.trim()}. Without it, a missing disk stops the boot.`);
  }
});

test("the swap file is 64 MiB, mode 600, has no holes, and is on", (t) => {
  if (linux) return t.skip(linux);
  const st = fs.statSync(swapfile, { throwIfNoEntry: false });
  assert.ok(st, "There is no sandbox/c9/swapfile. Run ./make-swap.sh.");
  assert.equal(st.size, 64 * MiB, `sandbox/c9/swapfile has ${st.size} bytes; it should be 67108864 (64 MiB).`);
  assert.equal((st.mode & 0o777).toString(8), "600", `sandbox/c9/swapfile has mode ${(st.mode & 0o777).toString(8)}. Swap holds pieces of other programs' memory: chmod 600 it.`);
  assert.ok(st.blocks * 512 >= st.size, `sandbox/c9/swapfile uses ${st.blocks * 512} bytes of disk for ${st.size} bytes: it has holes. Make it with dd, not truncate.`);
  assert.equal(readFs(swapfile).type, "swap", "sandbox/c9/swapfile has no swap header. Run mkswap on it (./make-swap.sh does).");
  const on = swaps().find((s) => s.name === swapfile);
  assert.ok(on, "The swap file is not on: /proc/swaps does not list it. Run ./make-swap.sh, or sudo swapon -a -T sandbox/c9/fstab.");
  assert.equal(on.type, "file", `/proc/swaps calls it ${on.type}, not file.`);
  writeFact("c9.p3.swapfile_kb", on.kb);
});

test("partition 3 of disk1.img holds swap, and it is on", (t) => {
  if (linux) return t.skip(linux);
  const p3 = diskPart(3);
  const part = readTable(img).partitions[2];
  assert.equal(readFs(img, part.start).type, "swap", "Partition 3 of disk1.img has no swap header. Fix TODO 3 in make-swap.sh.");
  const on = swaps().find((s) => s.name === `/dev/${p3.name}`);
  assert.ok(on, `/dev/${p3.name} is not on: /proc/swaps does not list it. Run ./make-swap.sh, or sudo swapon -a -T sandbox/c9/fstab.`);
  assert.equal(on.type, "partition", `/proc/swaps calls it ${on.type}, not partition.`);
  writeFact("c9.p3.swap_part_kb", on.kb);
});

test("sandbox/c9/fstab names all five by UUID or label, with nofail and the right pass numbers", (t) => {
  if (linux) return t.skip(linux);
  assert.ok(fs.existsSync(fstab), "There is no sandbox/c9/fstab. Run ./write-fstab.sh.");
  const entries = readFstab(fstab);
  assert.equal(entries.length, 5, `sandbox/c9/fstab has ${entries.length} lines; it should have 5 (ext4, vfat, lvm and two swap).`);
  for (const e of entries) {
    assert.ok(e.passno !== undefined, `This line has fewer than six fields: ${e.line}. fstab(5): what, where, type, options, dump, pass.`);
    assert.doesNotMatch(e.spec, /^\/dev\/(loop|sd|vd|nvme)/, `This line names a device by its kernel name: ${e.spec}. Use UUID= or LABEL=.`);
    assert.ok(e.options.includes("nofail"), `This line has no nofail: ${e.line}. These loop devices are gone after a reboot.`);
  }
  const at = (folder) => entries.find((e) => e.file === path.join(MNT, folder));
  const ext4 = at("ext4");
  assert.ok(ext4, "No line mounts on sandbox/c9/mnt/ext4. Fields must be absolute paths.");
  const p1 = readTable(img).partitions[0];
  assert.equal(ext4.spec, `UUID=${readFs(img, p1.start).uuid}`, `The ext4 line says ${ext4.spec}; the file system on partition 1 has UUID=${readFs(img, p1.start).uuid}.`);
  assert.equal(ext4.type, "ext4");
  assert.equal(ext4.passno, "2", `The ext4 line has pass ${ext4.passno}. Use 2: checked at boot, after the root file system (fstab(5)).`);
  const vfat = at("vfat");
  assert.ok(vfat, "No line mounts on sandbox/c9/mnt/vfat.");
  assert.match(vfat.spec, /^(LABEL=C9VFAT|UUID=)/, `The vfat line says ${vfat.spec}; use LABEL=C9VFAT.`);
  const lvm = at("lvm");
  assert.ok(lvm, "No line mounts on sandbox/c9/mnt/lvm.");
  assert.match(lvm.spec, /^UUID=/, `The logical volume line says ${lvm.spec}; use its UUID= from sudo blkid /dev/lnx-c9-vg/data.`);
  const dm = dmByName("lnx--c9--vg-data");
  const linked = byUuid(lvm.spec.slice(5));
  if (linked) assert.equal(linked, dm, `${lvm.spec} points to ${linked}, not to the logical volume ${dm}.`);
  assert.equal(lvm.passno, "2", `The logical volume line has pass ${lvm.passno}. Use 2.`);
  const swapLines = entries.filter((e) => e.type === "swap");
  assert.equal(swapLines.length, 2, `sandbox/c9/fstab has ${swapLines.length} swap lines; it should have 2.`);
  for (const s of swapLines) {
    assert.equal(s.file, "none", `A swap line has ${s.file} as its mount point; swap is not mounted, so write none.`);
    assert.equal(s.passno, "0", `A swap line has pass ${s.passno}. Swap holds no files, so nothing checks it: 0.`);
  }
  assert.ok(swapLines.some((s) => s.spec === swapfile), `No swap line names the file ${swapfile}. A swap file is named by its path.`);
  const p3 = readTable(img).partitions[2];
  const swapUuid = readFs(img, p3.start).uuid;
  assert.ok(swapLines.some((s) => s.spec === `UUID=${swapUuid}`), `No swap line names partition 3 by UUID=${swapUuid}.`);
  writeFact("c9.p3.fstab_entries_count", entries.length);
});

test("findmnt --verify accepts sandbox/c9/fstab, and everything in it is mounted or on", (t) => {
  if (linux) return t.skip(linux);
  assert.ok(fs.existsSync(fstab), "There is no sandbox/c9/fstab. Run ./write-fstab.sh.");
  const r = run(`findmnt --verify --verbose --tab-file "${fstab}"`);
  const out = `${r.stdout}\n${r.stderr}`;
  const errors = out.split("\n").filter((l) => /^\s*\[E\]/.test(l));
  assert.equal(errors.length, 0, `findmnt --verify found errors:\n${errors.join("\n")}`);
  assert.equal(r.code, 0, `findmnt --verify exited ${r.code}:\n${out.trim()}`);
  // Two warnings are expected: a swap file is a regular file, and without root findmnt may not
  // read a disk's type. Any other warning (unreachable source, wrong type) is a real mistake.
  const allowed = /is a directory or regular file|cannot detect on-disk filesystem type|systemd still uses the old version|target specified more than once/;
  const warnings = out.split("\n").filter((l) => /^\s*\[W\]/.test(l));
  const bad = warnings.filter((l) => !allowed.test(l));
  assert.equal(bad.length, 0, `findmnt --verify warns:\n${bad.join("\n")}\nAn unreachable UUID or label means the line names something that is not there.`);
  for (const e of readFstab(fstab)) {
    if (e.type === "swap") {
      const name = e.spec.startsWith("UUID=") ? `/dev/${diskPart(3).name}` : e.spec;
      assert.ok(swaps().some((s) => s.name === name), `${e.spec} is not on. Prove the file: sudo swapon -a -T sandbox/c9/fstab`);
    } else {
      assert.ok(mountAt(e.file), `Nothing is mounted on ${e.file}. Prove the file: sudo mount -a -T sandbox/c9/fstab`);
    }
  }
  writeFact("c9.p3.verify_warnings_count", warnings.length);
});
