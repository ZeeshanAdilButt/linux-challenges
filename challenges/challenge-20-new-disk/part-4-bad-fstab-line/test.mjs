// Challenge 20, part 4: an old fstab line for a disk that is gone would stop the next boot. It is
// found with findmnt --verify and mount -a -T, the file is copied first, and only that line is
// turned into a comment, so mount -a -T runs with no error and the shop-data line still works.
// The first test reads fix-fstab.sh and runs anywhere. The second reads sandbox/c20/evidence/p4.env,
// which fix-fstab.sh writes at its end, so it needs Linux. No sudo.
// Run: node --test challenges/challenge-20-new-disk/part-4-bad-fstab-line/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { evidence, scriptProblems, code } from "../evidence.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "fix-fstab.sh");
const RUN = "bash challenges/challenge-20-new-disk/part-4-bad-fstab-line/fix-fstab.sh";

test("fix-fstab.sh copies the fstab first, then comments out only the old line", () => {
  const problems = scriptProblems(script);
  assert.equal(problems.length, 0, problems.join(" "));
  const text = code(script);
  const copyAt = text.search(/cp\s+"\$tab"\s+"\$tab\.bak"/);
  assert.ok(copyAt >= 0, 'fix-fstab.sh must keep a copy before it changes anything: cp "$tab" "$tab.bak"');
  const fixAt = text.search(/sed -i[^\n]*\$old_uuid[^\n]*(# &|nofail)[^\n]*"\$tab"/);
  assert.ok(fixAt >= 0, 'fix-fstab.sh must change only the old line, found by its UUID: sed -i "s|^UUID=$old_uuid |# &|" "$tab"');
  assert.ok(copyAt < fixAt, "fix-fstab.sh changes the file before it copies it, so the copy holds the new version. Copy first.");
  assert.doesNotMatch(text, /[^>]>\s*"\$tab"/, 'fix-fstab.sh writes over the whole fstab with >. Change one line with sed -i, so your shop-data line stays.');
});

test("on your machine, mount -a -T runs clean, the old line is a comment, and shop-data still works", (t) => {
  const why = needs({ linux: true });
  if (why) return t.skip(why);
  const e = evidence("p4.env");
  assert.ok(e, `There is no sandbox/c20/evidence/p4.env. Run part 2, then plant-old-line.sh, then: ${RUN}`);
  assert.equal(e.old_active_without_nofail, "0", "The old-backup line is still active without nofail, so the next boot would stop on it. Put # in front of it (TODO 2), then run fix-fstab.sh again.");
  assert.equal(e.mount_rc, "0", `mount -a -T still ends with exit code ${e.mount_rc}. Read its error above the evidence line: it names the line that fails.`);
  assert.ok(Number(e.bak_old) >= 1, "sandbox/c20/fstab.bak is missing, or it was copied after the change, so it does not hold the old line. Add the copy (TODO 1); if the line is already a comment, take the # out, delete fstab.bak and run fix-fstab.sh again.");
  assert.equal(e.shop_line, "1", `sandbox/c20/fstab has ${e.shop_line} active lines for shop-data, not 1. Run part 2 again to write it, then plant-old-line.sh and fix-fstab.sh.`);
  assert.equal(e.shop_fstype, "ext4", `sandbox/c20/mnt/shop-data has ${e.shop_fstype || "nothing"} mounted, not ext4. Run part 2 again.`);
  writeFact("c20.p4.mount_exit_code", Number(e.mount_rc));
});
