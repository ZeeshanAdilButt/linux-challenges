// lookup.mjs: find a name in a hosts file, the first step of getent hosts NAME, without touching /etc/hosts.
// Usage: node lookup.mjs NAME [HOSTS_FILE]   (default: the file hosts next to this script, or $LNX_HOSTS)
// Prints "ADDRESS NAME" and exits 0, like getent hosts. Exits 2 when the name is not in the file, like getent.
// The file is read from the top, and the first line that names NAME wins, as in /etc/hosts.
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [name, fileArg] = process.argv.slice(2);
if (!name) {
  process.stderr.write("usage: node lookup.mjs NAME [HOSTS_FILE]\n");
  process.exit(1);
}
const file = fileArg ?? process.env.LNX_HOSTS ?? path.join(here, "hosts");
let text;
try {
  text = fs.readFileSync(file, "utf8");
} catch (err) {
  process.stderr.write(`lookup: cannot read ${file}: ${err.code}\n`);
  process.exit(1);
}
const lines = text.split("\n");
for (let i = 0; i < lines.length; i += 1) {
  const words = lines[i].replace(/\r$/, "").replace(/#.*/, "").trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) continue;
  const [address, ...names] = words;
  if (!net.isIP(address)) {
    process.stderr.write(`lookup: line ${i + 1} of ${path.basename(file)} does not start with an address: ${lines[i].trim()}\n`);
    continue;
  }
  if (names.map((n) => n.toLowerCase()).includes(name.toLowerCase())) {
    process.stdout.write(`${address} ${name}\n`);
    process.exit(0);
  }
}
process.exit(2);
