// Challenge 9, part 2: pv1.img and pv2.img are two disks on loop devices, pooled in the volume
// group lnx-c9-vg; its logical volume data was grown from 400 MiB to 700 MiB, so it now spans both
// disks, and its ext4 file system grew with it without losing keep.txt. Then a third disk, pv3.img,
// joined the pool and was taken out again, top down: lvremove, vgreduce, pvremove, losetup -d.
// The first two tests read make-lvm.sh, grow.sh and remove-disk.sh and run anywhere. The others read what your own
// run left in /sys/block, /proc/self/mountinfo and the mounted file system. They need Linux, and
// none of them needs root: LVM's own pvs, vgs and lvs do, so the tests never call them.
// Run: node --test challenges/challenge-9-a-disk-of-your-own/part-2-lvm-and-grow/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { BOX, MNT, MiB, loopOf, blockBytes, dmByName, dmSlaves, mountAt } from "../state.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const makeLvm = pick(here, "make-lvm.sh");
const grow = pick(here, "grow.sh");
const removeDisk = pick(here, "remove-disk.sh");
const linux = needs({ linux: true });
// device-mapper writes a hyphen inside a VG or LV name twice, so lnx-c9-vg/data is lnx--c9--vg-data.
const DM_NAME = "lnx--c9--vg-data";

// The LVM label sits in one of the first four sectors of a physical volume and starts with LABELONE.
function hasLvmLabel(file) {
  const fd = fs.openSync(file, "r");
  try {
    const b = Buffer.alloc(4 * 512);
    fs.readSync(fd, b, 0, b.length, 0);
    return b.includes("LABELONE");
  } finally {
    fs.closeSync(fd);
  }
}

// The script without comment lines, so a TODO comment cannot count as a command.
const commands = (text) => text.split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");

function readScript(file) {
  const name = path.basename(file);
  assert.ok(fs.statSync(file).mode & 0o100, `${name} is not executable. Fix with: chmod u+x ${name}`);
  const syntax = run(`bash -n "${file}"`);
  assert.equal(syntax.code, 0, `bash cannot read ${name}: ${syntax.stderr.trim()}`);
  const text = fs.readFileSync(file, "utf8");
  const todo = text.split("\n").filter((l) => /TODO/.test(l));
  assert.equal(todo.length, 0, `${name} still has a TODO: ${todo[0]?.trim()}`);
  assert.doesNotMatch(text, /\/dev\/(sd|vd|xvd|hd|nvme|mmcblk)/, `${name} names a real disk. Use only the loop devices of pv1.img and pv2.img.`);
  return text;
}

function theVolume() {
  const dm = dmByName(DM_NAME);
  assert.ok(dm, `There is no logical volume ${DM_NAME} (lnx-c9-vg/data). Run ./make-lvm.sh; if you ran undo.sh, the script switches it on again.`);
  return dm;
}

test("make-lvm.sh pools both disks, and grow.sh grows the file system with the volume", () => {
  const a = readScript(makeLvm);
  assert.match(a, /for d in "\$d1" "\$d2"/, "make-lvm.sh must make both loop devices physical volumes: for d in \"$d1\" \"$d2\"; do");
  assert.match(a, /vgcreate "\$vg" "\$d1" "\$d2"/, "make-lvm.sh must make the volume group of both disks: vgcreate \"$vg\" \"$d1\" \"$d2\"");
  assert.match(a, /lvcreate -n data -L 400M/, "make-lvm.sh must make the 400 MiB volume data: lvcreate -n data -L 400M \"$vg\"");
  const b = readScript(grow);
  assert.match(b, /lvextend[^\n]*(-r\b|--resizefs)/, "grow.sh runs lvextend without -r, so only the volume grows and the file system keeps its old size. Add -r.");
});

test("remove-disk.sh takes the scratch disk apart top down: lvremove, vgreduce, pvremove, losetup -d", () => {
  const text = commands(readScript(removeDisk));
  const at = (re) => text.search(re);
  const steps = [
    ["lvremove", /lvremove -y "\$vg\/scratch"/],
    ["vgreduce", /vgreduce "\$vg" "\$d3"/],
    ["pvremove", /pvremove "\$d3"/],
    ["losetup -d", /losetup -d "\$d3"/],
  ];
  for (const [name, re] of steps) {
    assert.ok(at(re) >= 0, `remove-disk.sh never runs ${name} on the scratch disk. Step 3 needs: lvremove, then vgreduce "$vg" "$d3", then pvremove "$d3"; step 4 detaches it.`);
  }
  for (let i = 1; i < steps.length; i++) {
    assert.ok(at(steps[i - 1][1]) < at(steps[i][1]), `remove-disk.sh runs ${steps[i][0]} before ${steps[i - 1][0]}. Take storage apart top down: the volume, then the group, then the label, then the disk.`);
  }
});

test("pv1.img and pv2.img are 512 MiB each, on two loop devices", (t) => {
  if (linux) return t.skip(linux);
  for (const name of ["pv1.img", "pv2.img"]) {
    const f = path.join(BOX, name);
    const size = fs.statSync(f, { throwIfNoEntry: false })?.size;
    assert.equal(size, 512 * MiB, `sandbox/c9/${name} has ${size ?? "no"} bytes; it should be 536870912 (512 MiB). Run ./make-lvm.sh.`);
    assert.ok(loopOf(f), `sandbox/c9/${name} is not attached to a loop device. Run ./make-lvm.sh again.`);
  }
});

test("the logical volume data is 700 MiB and spans both disks", (t) => {
  if (linux) return t.skip(linux);
  const dm = theVolume();
  const loops = [loopOf(path.join(BOX, "pv1.img")), loopOf(path.join(BOX, "pv2.img"))].sort();
  const slaves = dmSlaves(dm);
  assert.deepEqual(slaves, loops, `data is built on ${slaves.join(" and ")}, not on both ${loops.join(" and ")}. Put both disks in lnx-c9-vg (TODO 1 and 2, or vgextend), then run ./grow.sh.`);
  const bytes = blockBytes(`/sys/block/${dm}`);
  assert.equal(bytes, 700 * MiB, `data is ${bytes / MiB} MiB; it should be 700 MiB after ./grow.sh.`);
  writeFact("c9.p2.pv_count", slaves.length);
  writeFact("c9.p2.lv_mb", bytes / MiB);
});

test("its ext4 file system grew to fill the volume, mounted, and keep.txt survived", (t) => {
  if (linux) return t.skip(linux);
  const dm = theVolume();
  const target = path.join(MNT, "lvm");
  const m = mountAt(target);
  assert.ok(m, "Nothing is mounted on sandbox/c9/mnt/lvm. Run ./make-lvm.sh again.");
  assert.equal(m.dev, fs.readFileSync(`/sys/block/${dm}/dev`, "utf8").trim(), `sandbox/c9/mnt/lvm holds ${m.source}, not lnx-c9-vg/data.`);
  assert.equal(m.fstype, "ext4", `sandbox/c9/mnt/lvm is ${m.fstype}, not ext4.`);
  const lv = blockBytes(`/sys/block/${dm}`);
  const s = fs.statfsSync(target);
  const fsBytes = s.blocks * s.bsize;
  assert.ok(fsBytes >= lv * 0.85, `The volume is ${lv / MiB} MiB, but the file system on it is only ${Math.round(fsBytes / MiB)} MiB (df -h sandbox/c9/mnt/lvm). The volume grew, the file system did not: run sudo resize2fs /dev/lnx-c9-vg/data, and add -r to lvextend in grow.sh.`);
  const keep = path.join(target, "keep.txt");
  assert.ok(fs.existsSync(keep), "keep.txt is gone from sandbox/c9/mnt/lvm. Growing must not lose data: did something make a new file system?");
  assert.equal(fs.readFileSync(keep, "utf8").trim(), "written before the volume grew", "keep.txt has changed. It should still say: written before the volume grew");
  writeFact("c9.p2.fs_mb", Math.round(fsBytes / MiB));
});

test("pv3.img was taken out of the pool: no scratch volume, no LVM label, no loop device", (t) => {
  if (linux) return t.skip(linux);
  const f = path.join(BOX, "pv3.img");
  const size = fs.statSync(f, { throwIfNoEntry: false })?.size;
  assert.equal(size, 64 * MiB, `sandbox/c9/pv3.img has ${size ?? "no"} bytes; it should be 67108864 (64 MiB). Run ./remove-disk.sh after ./grow.sh.`);
  assert.equal(dmByName("lnx--c9--vg-scratch"), null, "The volume scratch still exists. remove-disk.sh must remove it with lvremove before anything else.");
  assert.equal(hasLvmLabel(f), false, "pv3.img still has an LVM label (LABELONE), so it is still a physical volume, maybe still in lnx-c9-vg. Add vgreduce and pvremove (TODO 1 and 2), then run ./remove-disk.sh again: it attaches pv3.img so LVM sees it, and takes it out.");
  assert.equal(loopOf(f), null, `pv3.img is still attached to /dev/${loopOf(f)}. The script detaches it with losetup -d once LVM has let go: run ./remove-disk.sh again.`);
  const dm = theVolume();
  assert.equal(blockBytes(`/sys/block/${dm}`), 700 * MiB, "data is no longer 700 MiB. Taking the scratch disk out must not touch the volume data.");
  writeFact("c9.p2.removed_disk_mb", size / MiB);
});
