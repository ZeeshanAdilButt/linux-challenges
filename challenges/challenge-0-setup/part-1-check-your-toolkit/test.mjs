// Challenge 0, part 1: the toolkit check ran on this machine and found nothing that stops the course.
// Run: node --test challenges/challenge-0-setup/part-1-check-your-toolkit/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFacts } from "../../../toolkit/facts.mjs";

const facts = readFacts();

test("the toolkit check has run on this machine", () => {
  assert.ok("c0.p1.environment_name" in facts, "No facts from the check yet. Run: node toolkit/check-setup.mjs");
});

test("no hard check failed", () => {
  assert.equal(facts["c0.p1.fail_count"], 0, "The check printed a FAIL line. Fix it, then run node toolkit/check-setup.mjs again.");
});

test("the environment is one the course supports", () => {
  assert.ok(["wsl2", "linux", "codespace", "macos"].includes(facts["c0.p1.environment_name"]),
    `Environment ${facts["c0.p1.environment_name"]} is not supported. See chapter 2.2.`);
});

test("at least 2 GB of disk is free", () => {
  assert.ok(facts["c0.p1.disk_free_gb"] >= 2, `Only ${facts["c0.p1.disk_free_gb"]} GB free. Free some space first.`);
});
