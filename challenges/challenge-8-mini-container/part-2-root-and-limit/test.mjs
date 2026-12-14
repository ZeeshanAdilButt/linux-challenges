// Challenge 8, part 2: fetch-rootfs.sh never unpacks a download it could not check, and
// mini-container.sh gives the box an Alpine root (pivot_root, old root detached) and a cgroup,
// lnx-c8-box, with memory.max at 64 MiB.
// The first four tests run anywhere: they run fetch-rootfs.sh against a small fake download
// in sandbox/c8/test-fetch, and read mini-container.sh. The others read what your own run of
// ./mini-container.sh saved in sandbox/c8/p2, so they need Linux. No test calls sudo.
// Run: node --test challenges/challenge-8-mini-container/part-2-root-and-limit/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { run, ROOT, sandbox, removeInSandbox, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const fetchScript = pick(here, "fetch-rootfs.sh");
const script = pick(here, "mini-container.sh");
const out = path.join(ROOT, "sandbox", "c8", "p2");
const linux = needs({ linux: true });
const arch = { x64: "x86_64", arm64: "aarch64" }[os.arch()];
const file = `alpine-minirootfs-3.24.4-${arch}.tar.gz`;
// The sizes Alpine's server gave for the real files on 2026-11-15 (research dossier, L22).
const realBytes = { x86_64: 3704088, aarch64: 4029843 };
const MiB64 = 64 * 1024 * 1024;

/** A fake mirror with a tiny tarball; sha is "good", "bad" or "missing". Returns the env for fetch-rootfs.sh. */
function fakeMirror(sha) {
  const base = path.join(sandbox(8), "test-fetch");
  removeInSandbox(base);
  const src = path.join(base, "src");
  const mirror = path.join(base, "mirror", arch);
  fs.mkdirSync(path.join(src, "etc"), { recursive: true });
  fs.mkdirSync(mirror, { recursive: true });
  fs.writeFileSync(path.join(src, "etc", "alpine-release"), "0.0.0-test\n");
  const made = run(`tar -czf "${path.join(mirror, file)}" -C "${src}" etc`);
  assert.equal(made.code, 0, `The test could not make its fake download: ${made.stderr.trim()}`);
  const bytes = fs.readFileSync(path.join(mirror, file));
  const good = crypto.createHash("sha256").update(bytes).digest("hex");
  const wrong = crypto.createHash("sha256").update("not the file").digest("hex");
  if (sha !== "missing") fs.writeFileSync(path.join(mirror, `${file}.sha256`), `${sha === "good" ? good : wrong}  ${file}\n`);
  const env = { LNX_C8_MIRROR: pathToFileURL(path.join(base, "mirror")).href, LNX_C8_DIR: path.join(base, "c8") };
  return { base, env, rootfs: path.join(base, "c8", "rootfs") };
}

/** Read a key=value file that probe.sh or mini-container.sh wrote. */
function readProbe(name) {
  const f = path.join(out, name);
  assert.ok(fs.existsSync(f), `There is no sandbox/c8/p2/${name}. Run ./fetch-rootfs.sh, then ./mini-container.sh, in the part folder first.`);
  const values = {};
  for (const line of fs.readFileSync(f, "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0) values[line.slice(0, i)] = line.slice(i + 1).trim();
  }
  assert.ok(values.hostname, `sandbox/c8/p2/${name} is empty, so the last run stopped before probe.sh ran. Run ./mini-container.sh again and read the first error it prints.`);
  return values;
}

test("fetch-rootfs.sh refuses a download that does not match its .sha256 file", (t) => {
  if (!arch) return t.skip(`no Alpine root for ${os.arch()}`);
  const { base, env, rootfs } = fakeMirror("bad");
  const r = run(`"${fetchScript}"`, { env });
  assert.notEqual(r.code, 0, "fetch-rootfs.sh exited 0 for a download whose checksum is wrong. Check it with sha256sum -c and stop with fail when it does not match.");
  assert.ok(!fs.existsSync(path.join(rootfs, "etc", "alpine-release")), "fetch-rootfs.sh unpacked a download whose checksum is wrong. The check must come before tar.");
  removeInSandbox(base);
});

test("fetch-rootfs.sh refuses to unpack when there is no .sha256 file", (t) => {
  if (!arch) return t.skip(`no Alpine root for ${os.arch()}`);
  const { base, env, rootfs } = fakeMirror("missing");
  const r = run(`"${fetchScript}"`, { env });
  assert.notEqual(r.code, 0, "fetch-rootfs.sh exited 0 although the .sha256 file could not be downloaded. Without it nothing can be checked, so it must stop.");
  assert.ok(!fs.existsSync(path.join(rootfs, "etc", "alpine-release")), "fetch-rootfs.sh unpacked a download it could not check.");
  removeInSandbox(base);
});

test("fetch-rootfs.sh unpacks a download that matches its .sha256 file", (t) => {
  if (!arch) return t.skip(`no Alpine root for ${os.arch()}`);
  const { base, env, rootfs } = fakeMirror("good");
  const r = run(`"${fetchScript}"`, { env });
  assert.equal(r.code, 0, `fetch-rootfs.sh failed on a good download: ${r.stderr.trim()}`);
  assert.ok(fs.existsSync(path.join(rootfs, "etc", "alpine-release")), "fetch-rootfs.sh did not unpack a good download into rootfs/.");
  removeInSandbox(base);
});

test("mini-container.sh has no TODO left, and uses pivot_root, umount -l and a 64 MiB memory.max", () => {
  const text = fs.readFileSync(script, "utf8");
  assert.ok(fs.statSync(script).mode & 0o100, "mini-container.sh is not executable. Fix with: chmod u+x mini-container.sh");
  const syntax = run(`bash -n "${script}"`);
  assert.equal(syntax.code, 0, `bash cannot read the script: ${syntax.stderr.trim()}`);
  const todo = text.split("\n").filter((l) => /TODO/.test(l));
  assert.equal(todo.length, 0, `mini-container.sh still has a TODO: ${todo[0]?.trim()}`);
  assert.match(text, /pivot_root \. old-root/, "The inside half must swap the roots with: pivot_root . old-root");
  assert.match(text, /umount -l \/old-root/, "After pivot_root, detach the old root with: umount -l /old-root");
  assert.match(text, /67108864/, "Write 64 MiB as bytes into memory.max: 64 x 1024 x 1024 = 67108864.");
});

test("the download is the real Alpine 3.24.4 file for your machine", (t) => {
  if (linux) return t.skip(linux);
  if (!arch) return t.skip(`no Alpine root for ${os.arch()}`);
  const f = path.join(ROOT, "sandbox", "c8", "download", file);
  assert.ok(fs.existsSync(f), `There is no sandbox/c8/download/${file}. Run ./fetch-rootfs.sh first.`);
  const size = fs.statSync(f).size;
  assert.equal(size, realBytes[arch], `${file} has ${size} bytes; the real file has ${realBytes[arch]}. Run ./fetch-rootfs.sh again: it checks the file and removes a bad one.`);
  writeFact("c8.p2.download_bytes", size);
});

test("inside the box, / is Alpine and your machine's root is gone", (t) => {
  if (linux) return t.skip(linux);
  const box = readProbe("box.txt");
  const host = readProbe("host.txt");
  assert.equal(box.os, "alpine 3.24.4", `Inside the box, /etc/os-release says ${box.os ?? "(nothing)"}. The box should run on the Alpine root from sandbox/c8/rootfs.`);
  assert.notEqual(host.os, "alpine 3.24.4", "Your machine itself says it is Alpine. host.txt must come from probe.sh run outside the box.");
  assert.equal(box.old_root_entries, "0", `The box can still reach ${box.old_root_entries ?? "some"} entries of your machine's root under /old-root. Add umount -l /old-root after pivot_root.`);
  assert.equal(box.hostname, "lnx-c8-box", `The hostname inside is ${box.hostname}. Keep the part 1 flags.`);
  assert.equal(box.pid, "1", `probe.sh had PID ${box.pid} inside. Keep the part 1 flags.`);
  writeFact("c8.p2.os_name", box.os);
});

test("the box is in the cgroup lnx-c8-box, and reads its limit as 64 MiB", (t) => {
  if (linux) return t.skip(linux);
  const box = readProbe("box.txt");
  const host = readProbe("host.txt");
  assert.equal(box.cgroup, "0::/lnx-c8-box", `/proc/self/cgroup inside the box says ${box.cgroup ?? "(nothing)"}. in_cgroup must write the PID into /sys/fs/cgroup/lnx-c8-box/cgroup.procs.`);
  assert.equal(host.cgroup_memory_max, String(MiB64), `memory.max of the cgroup reads ${host.cgroup_memory_max ?? "(nothing)"} from outside. Write 67108864 into it.`);
  assert.equal(box.memory_max, String(MiB64), `Inside the box /sys/fs/cgroup/memory.max reads ${box.memory_max ?? "(nothing)"}. The inside half bind mounts the cgroup folder there.`);
  writeFact("c8.p2.memory_max_bytes", Number(box.memory_max));
  writeFact("c8.p2.oom_kill_count", Number(host.cgroup_oom_kill ?? 0));
});
