// state.mjs, challenge 9: read what you built without root, the way the tests need it.
// Nothing here calls sudo. It reads three kinds of things anyone may read:
//   - /sys/block, where the kernel lists loop devices, partitions and logical volumes
//   - /proc/self/mountinfo and /proc/swaps, where it lists mounts and swap areas
//   - the disk image files in sandbox/c9, which are your own files: the partition table and the
//     first bytes of each file system are read straight from them, as the kernel would.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../../toolkit/facts.mjs";

export const BOX = path.join(ROOT, "sandbox", "c9");
export const MNT = path.join(BOX, "mnt");
export const MiB = 1024 * 1024;
const SECTOR = 512;

function readAt(fd, pos, len) {
  const b = Buffer.alloc(len);
  fs.readSync(fd, b, 0, len, pos);
  return b;
}

const read = (f) => fs.readFileSync(f, "utf8").trim();

/** The loop device name (for example loop0) whose backing file is `file`, or null. */
export function loopOf(file) {
  let want;
  try {
    want = fs.realpathSync(file);
  } catch {
    return null;
  }
  let names = [];
  try {
    names = fs.readdirSync("/sys/block").filter((n) => n.startsWith("loop"));
  } catch {
    return null;
  }
  for (const name of names) {
    try {
      if (read(`/sys/block/${name}/loop/backing_file`) === want) return name;
    } catch {
      // not attached
    }
  }
  return null;
}

/** Size in bytes of a block device under /sys/block (a disk, a loop device or a dm device). */
export function blockBytes(sysPath) {
  return Number(read(path.join(sysPath, "size"))) * SECTOR;
}

/** The partitions the kernel sees on a loop device: [{ name, number, dev, bytes }]. */
export function kernelPartitions(loop) {
  const dir = `/sys/block/${loop}`;
  return fs.readdirSync(dir)
    .filter((n) => n.startsWith(`${loop}p`))
    .map((name) => ({
      name,
      number: Number(read(path.join(dir, name, "partition"))),
      dev: read(path.join(dir, name, "dev")),
      bytes: blockBytes(path.join(dir, name)),
    }))
    .sort((a, b) => a.number - b.number);
}

/** The partition table in a disk image: { type: "gpt" | "dos" | "none", partitions: [...] }. */
export function readTable(file) {
  const fd = fs.openSync(file, "r");
  try {
    const mbr = readAt(fd, 0, SECTOR);
    if (mbr[510] !== 0x55 || mbr[511] !== 0xaa) return { type: "none", partitions: [] };
    const gpt = readAt(fd, SECTOR, 92);
    if (gpt.toString("latin1", 0, 8) === "EFI PART") {
      const entriesAt = Number(gpt.readBigUInt64LE(72)) * SECTOR;
      const count = gpt.readUInt32LE(80);
      const size = gpt.readUInt32LE(84);
      const partitions = [];
      for (let i = 0; i < count; i += 1) {
        const e = readAt(fd, entriesAt + i * size, size);
        if (e.subarray(0, 16).every((x) => x === 0)) continue;
        const first = Number(e.readBigUInt64LE(32));
        const last = Number(e.readBigUInt64LE(40));
        partitions.push({
          number: i + 1,
          name: e.toString("utf16le", 56, 128).replace(/\0.*$/s, ""),
          start: first * SECTOR,
          bytes: (last - first + 1) * SECTOR,
        });
      }
      return { type: "gpt", partitions };
    }
    const partitions = [];
    for (let i = 0; i < 4; i += 1) {
      const e = mbr.subarray(446 + i * 16, 462 + i * 16);
      if (e[4] === 0) continue;
      partitions.push({ number: i + 1, name: "", start: e.readUInt32LE(8) * SECTOR, bytes: e.readUInt32LE(12) * SECTOR });
    }
    return { type: "dos", partitions };
  } finally {
    fs.closeSync(fd);
  }
}

function uuidOf(b) {
  const h = b.toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const text = (b) => b.toString("latin1").replace(/\0.*$/s, "").trim();

/**
 * What file system starts at byte `start` of `file`: { type, uuid, label }, or { type: null }.
 * ext4: the superblock 1024 bytes in, magic 0xEF53. VFAT: a boot sector that names FAT12, FAT16
 * or FAT32. Swap: SWAPSPACE2 at the end of the first 4 KiB page.
 */
export function readFs(file, start = 0) {
  const fd = fs.openSync(file, "r");
  try {
    const sb = readAt(fd, start + 1024, 136);
    if (sb.readUInt16LE(56) === 0xef53) {
      const extents = (sb.readUInt32LE(96) & 0x40) !== 0;
      return { type: extents ? "ext4" : "ext2/3", uuid: uuidOf(sb.subarray(104, 120)), label: text(sb.subarray(120, 136)) };
    }
    const boot = readAt(fd, start, SECTOR);
    const fat32 = boot.toString("latin1", 82, 90);
    const fat16 = boot.toString("latin1", 54, 62);
    if (boot[510] === 0x55 && boot[511] === 0xaa && (fat32.startsWith("FAT32") || /^FAT1[26]/.test(fat16))) {
      const big = fat32.startsWith("FAT32");
      const id = boot.readUInt32LE(big ? 67 : 39).toString(16).toUpperCase().padStart(8, "0");
      return { type: "vfat", uuid: `${id.slice(0, 4)}-${id.slice(4)}`, label: text(boot.subarray(big ? 71 : 43, big ? 82 : 54)) };
    }
    const page = readAt(fd, start, 4096);
    if (page.toString("latin1", 4086, 4096) === "SWAPSPACE2") {
      return { type: "swap", uuid: uuidOf(page.subarray(1036, 1052)), label: text(page.subarray(1052, 1068)) };
    }
    return { type: null };
  } finally {
    fs.closeSync(fd);
  }
}

/** Every mount this process can see: [{ dev, target, fstype, source, options }], from /proc/self/mountinfo. */
export function mounts() {
  const unescape = (s) => s.replace(/\\([0-7]{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)));
  return read("/proc/self/mountinfo").split("\n").map((line) => {
    const [left, right] = line.split(" - ");
    const f = left.split(" ");
    const r = right.split(" ");
    return { dev: f[2], target: unescape(f[4]), options: f[5], fstype: r[0], source: unescape(r[1]) };
  });
}

/** The mount on exactly this folder, or undefined (the last one wins, as in the kernel). */
export function mountAt(target) {
  return mounts().filter((m) => m.target === target).pop();
}

/** Active swap areas: [{ name, type, kb, usedKb, priority }], from /proc/swaps. */
export function swaps() {
  const unescape = (s) => s.replace(/\\([0-7]{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)));
  return read("/proc/swaps").split("\n").slice(1).filter(Boolean).map((line) => {
    const [name, type, kb, usedKb, priority] = line.trim().split(/\s+/);
    return { name: unescape(name), type, kb: Number(kb), usedKb: Number(usedKb), priority: Number(priority) };
  });
}

/** The device-mapper device (for example dm-0) named `dmName`, or null. */
export function dmByName(dmName) {
  let names = [];
  try {
    names = fs.readdirSync("/sys/block").filter((n) => n.startsWith("dm-"));
  } catch {
    return null;
  }
  return names.find((n) => {
    try {
      return read(`/sys/block/${n}/dm/name`) === dmName;
    } catch {
      return false;
    }
  }) ?? null;
}

/** The devices a dm device is built on, for example ["loop1", "loop2"]. */
export function dmSlaves(dm) {
  return fs.readdirSync(`/sys/block/${dm}/slaves`).sort();
}

/** The device a /dev/disk/by-uuid link points to (for example dm-0 or loop0p1), or null. */
export function byUuid(uuid) {
  try {
    return path.basename(fs.realpathSync(`/dev/disk/by-uuid/${uuid}`));
  } catch {
    return null;
  }
}

/** Parse an fstab file: [{ line, spec, file, type, options: [...], freq, passno }], comments skipped. */
export function readFstab(f) {
  return fs.readFileSync(f, "utf8").split("\n").map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((line) => {
      const [spec, file, type, options = "", freq, passno] = line.split(/\s+/);
      return { line, spec, file, type, options: options.split(","), freq, passno };
    });
}
