// Challenge 2, part 2: a shared folder for the group lnx-c2-team, open to its members and closed to everyone else.
// The test reads users, groups and modes; it never calls sudo. Linux only.
// Run: node --test challenges/challenge-2-permissions/part-2-a-shared-group-folder/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "setup-team.sh");
const why = needs({ linux: true });
const TEAM = "lnx-c2-team";
const GUEST = "lnx-c2-guest";
const DIR = "/srv/lnx-c2-team";
const SETUP = "sudo bash challenges/challenge-2-permissions/part-2-a-shared-group-folder/setup-team.sh";
const me = os.userInfo().username;

// getent group prints name:password:GID:member,member
function team() {
  const r = run(`getent group ${TEAM}`);
  if (r.code !== 0) return null;
  const [, , gid, members] = r.stdout.trim().split(":");
  return { gid: Number(gid), members: members ? members.split(",") : [] };
}

test("setup-team.sh gives the folder to the group, not to everyone", (t) => {
  if (why) return t.skip(why);
  const code = fs.readFileSync(script, "utf8").split("\n").filter((line) => !/^\s*#/.test(line)).join("\n");
  assert.doesNotMatch(code, /777/, "setup-team.sh still opens the folder with 777: every user on the machine may add, change and delete files in it. Give it to the group instead.");
  assert.match(code, /\b(chgrp|chown)\b/, `setup-team.sh never gives the folder to the group ${TEAM}. Look up chgrp in chapter 4.4.`);
});

test(`the group ${TEAM} exists`, (t) => {
  if (why) return t.skip(why);
  assert.ok(team(), `There is no group ${TEAM} yet. Read setup-team.sh, then run: ${SETUP}`);
});

test(`you and ${GUEST} are members of ${TEAM}`, (t) => {
  if (why) return t.skip(why);
  const g = team();
  assert.ok(g, `There is no group ${TEAM} yet. Run: ${SETUP}`);
  for (const user of [me, GUEST]) {
    assert.ok(g.members.includes(user), `${user} is not in ${TEAM}. Check with: getent group ${TEAM}. Run setup-team.sh again with sudo.`);
  }
  writeFact("c2.p2.team_members_count", g.members.length);
});

test(`${DIR} belongs to the group and gives others nothing`, (t) => {
  if (why) return t.skip(why);
  const g = team();
  assert.ok(g, `There is no group ${TEAM} yet. Run: ${SETUP}`);
  assert.ok(fs.existsSync(DIR), `${DIR} does not exist. Run: ${SETUP}`);
  const st = fs.statSync(DIR);
  const mode = (st.mode & 0o7777).toString(8);
  assert.equal(st.gid, g.gid, `${DIR} does not belong to the group ${TEAM}. Check with: ls -ld ${DIR}. Fix setup-team.sh with chgrp and run it again.`);
  assert.equal(st.mode & 0o007, 0, `${DIR} is ${mode}: users outside the group may still use it. Others should get 0.`);
  assert.equal(st.mode & 0o070, 0o070, `${DIR} is ${mode}: the group needs r, w and x to list, add and enter.`);
  assert.ok(st.mode & 0o2000, `${DIR} is ${mode}: without the setgid bit (the 2 in 2770), a new file gets its maker's own group, and the others in the team cannot read it.`);
  writeFact("c2.p2.shared_mode_octal", mode);
});

test(`this terminal already has the group ${TEAM}`, (t) => {
  if (why) return t.skip(why);
  const g = team();
  assert.ok(g, `There is no group ${TEAM} yet. Run: ${SETUP}`);
  assert.ok(process.getgroups().includes(g.gid), `You are in ${TEAM} on paper, but this terminal started before that. Groups are read when you log in. Log out and in again, or run newgrp ${TEAM} to start a shell that has it, then check with: id`);
});

test(`a file that ${GUEST} makes in ${DIR} belongs to the team`, (t) => {
  if (why) return t.skip(why);
  const g = team();
  assert.ok(g, `There is no group ${TEAM} yet. Run: ${SETUP}`);
  const file = path.join(DIR, "from-guest.txt");
  let st;
  try {
    st = fs.statSync(file);
  } catch (e) {
    if (e.code === "EACCES") assert.fail(`This terminal cannot enter ${DIR} yet. Log out and in, or run newgrp ${TEAM}, then check with: id`);
    assert.fail(`${file} does not exist. Make it as the guest: sudo -u ${GUEST} touch ${file}`);
  }
  const guestUid = Number(run(`id -u ${GUEST}`).stdout.trim());
  assert.equal(st.uid, guestUid, `${file} was not made by ${GUEST}. Remove it with rm, then: sudo -u ${GUEST} touch ${file}`);
  assert.equal(st.gid, g.gid, `${file} belongs to the guest's own group, not to ${TEAM}. Add the setgid bit (chmod 2770), remove the file, and make it again.`);
});
