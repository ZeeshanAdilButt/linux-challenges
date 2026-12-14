// Helpers the three tests of challenge 10 share. No npm dependencies.
// The tests only read: files, /proc, /sys and what systemctl and modprobe print. They never call sudo.
import fs from "node:fs";
import path from "node:path";
import { ROOT, run } from "../../toolkit/sh.mjs";

// modprobe, modinfo and sysctl live in /usr/sbin; add it in case PATH lacks it.
const SBIN_PATH = `${process.env.PATH ?? ""}:/usr/sbin:/sbin`;

/** Run a command with /usr/sbin on the PATH. Never throws. */
export function sbin(command) {
  return run(command, { env: { PATH: SBIN_PATH } });
}

/** The folder this challenge writes in: <repo>/sandbox/c10. */
export const BOX = path.join(ROOT, "sandbox", "c10");

/** The trimmed text of a file in sandbox/c10, or null when it is missing. */
export function boxFile(name) {
  const p = path.join(BOX, name);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8").trim() : null;
}

/** Why a kernel setting cannot be changed here, or null. A Codespace is a container. */
export function notInContainer() {
  if (process.env.CODESPACES === "true") {
    return "a Codespace is a container: it shares a kernel it may not change. Use WSL2 or a virtual machine (chapter 14.6).";
  }
  return null;
}

/** The lines of a config file that are not empty and not comments (# or ;). */
export function settingLines(text) {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#") && !l.startsWith(";"));
}

/** The text of a file with its comments and blank lines removed, to compare two copies. */
export function meaning(text) {
  return settingLines(text).map((l) => l.replace(/\s+/g, " ")).join("\n");
}
