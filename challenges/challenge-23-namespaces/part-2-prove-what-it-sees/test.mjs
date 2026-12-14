// Challenge 23, part 2: prove.sh runs ps and hostname inside the box with nsenter, and compares
// namespace links: the box sees only itself and its own name, and shares your network.
// The first test reads the script and runs anywhere. The second reads what your own run of
// ./prove.sh saved in sandbox/c23/p2/proof.txt, so it needs Linux. No test calls sudo.
// Run: node --test challenges/challenge-23-namespaces/part-2-prove-what-it-sees/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { readKv, checkScript } from "../helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "prove.sh");
const linux = needs({ linux: true });

test("prove.sh runs ps in the box's PID and mount namespaces and hostname in its UTS namespace", () => {
  const code = checkScript(script);
  assert.match(code, /nsenter -t "?\$pid"? -p -m ps -e/, "Run ps -e inside the box with nsenter -t \"$pid\" -p -m: ps reads /proc, so it needs the box's mount namespace too.");
  assert.match(code, /box_hostname=\$\(sudo nsenter -t "?\$pid"? -u hostname\)/, "Ask the box for its name with sudo nsenter -t \"$pid\" -u hostname.");
  assert.doesNotMatch(code, /\bkill\b|unshare|ip netns add/, "prove.sh only reads. It must not start, stop or change anything.");
});

test("the box sees only itself and its own name, and shares your network", (t) => {
  if (linux) return t.skip(linux);
  const p = readKv("p2/proof.txt", "Run ./prove.sh in the part folder first; it saves this file.");
  assert.equal(p.box_hostname, "lnx-c23-box", `Inside, the hostname is ${p.box_hostname}. That is your machine's name if nsenter did not join the UTS namespace.`);
  assert.ok(Number(p.box_procs) <= 3, `The box lists ${p.box_procs} processes. That is your machine's list: join the PID and the mount namespace.`);
  assert.ok(Number(p.host_procs) > Number(p.box_procs), `Your machine lists ${p.host_procs} processes and the box ${p.box_procs}. The box should see far fewer.`);
  assert.equal(p.pid1_inside, "sleep", `PID 1 inside the box is ${p.pid1_inside || "(nothing)"}; box-init.sh became sleep.`);
  assert.equal(p.same_pid, "no", "same_pid=yes: the box shares your PID namespace. Run part 1 again.");
  assert.equal(p.same_uts, "no", "same_uts=yes: the box shares your hostname.");
  assert.equal(p.same_mnt, "no", "same_mnt=yes: the box has no mount namespace of its own.");
  assert.equal(p.same_net, "yes", "same_net=no: no flag asked for a network namespace.");
  writeFact("c23.p2.box_procs_count", Number(p.box_procs));
  writeFact("c23.p2.host_procs_count", Number(p.host_procs));
});
