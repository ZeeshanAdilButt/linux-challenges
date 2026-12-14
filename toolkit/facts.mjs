// Read and write facts.json at the root of the repository.
// A fact name is c<challenge>.p<part>.<what>_<unit>, for example c3.p2.stop_ms.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "facts.json");

export function readFacts() {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return {};
  }
}

export function writeFact(name, value) {
  if (!/^c\d+\.p\d+\.[a-z0-9_]+$/.test(name)) throw new Error(`bad fact name: ${name}`);
  const facts = readFacts();
  facts[name] = value;
  const sorted = Object.fromEntries(Object.entries(facts).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })));
  fs.writeFileSync(FILE, JSON.stringify(sorted, null, 2) + "\n");
  return value;
}

export function fact(name) {
  return readFacts()[name];
}
