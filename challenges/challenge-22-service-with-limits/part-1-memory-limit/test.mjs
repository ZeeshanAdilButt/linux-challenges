// Challenge 22, part 1: limits.conf holds lnx-c22-oven to 150 MiB, in the [Service] section.
// The first test reads the file and runs anywhere. The second asks your user systemd what it
// uses now, after apply.sh, so it needs systemd. No test calls sudo or changes the service.
// Run: node --test challenges/challenge-22-service-with-limits/part-1-memory-limit/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readDropIn, expectSetting, show } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = pick(here, "limits.conf");
const systemd = needs({ systemd: true });

test("limits.conf sets MemoryMax=150M under [Service]", () => {
  const settings = readDropIn(file);
  expectSetting(settings, "MemoryMax", ["150M", "157286400"], "Write 150M: systemd counts sizes in steps of 1024, so that is 150 MiB.");
});

test("your user systemd holds lnx-c22-oven to 157286400 bytes and it runs", (t) => {
  if (systemd) return t.skip(systemd);
  const max = show("MemoryMax");
  assert.equal(max, "157286400", `systemctl --user show -p MemoryMax lnx-c22-oven prints ${max || "(nothing)"}. Run apply.sh with your limits.conf; infinity means systemd has not read a limit.`);
  assert.equal(show("ActiveState"), "active", "lnx-c22-oven is not active. Run setup.sh again, then apply.sh.");
  writeFact("c22.p1.memory_max_bytes", Number(max));
});
