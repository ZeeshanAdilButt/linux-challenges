// Challenge 13: the users and permissions office.
// The first test reads your office.sh (reference/office.sh when LNX_REFERENCE=1) and runs
// everywhere. The other five read the live machine after you ran setup.sh and office.sh with
// sudo, and skip where there is no Linux. The test itself never calls sudo.
// Run: node --test challenges/challenge-13-permissions-office/part-1-the-office/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run, pick, needs } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const office = pick(here, "office.sh");
const code = fs.readFileSync(office, "utf8").split("\n").filter((l) => !/^\s*#/.test(l)).map((l) => l.replace(/\s#.*$/, ""));
const groups = (user) => { const r = run(`id -nG ${user}`); return r.code === 0 ? r.stdout.trim().split(/\s+/) : null; };
const gid = (group) => { const r = run(`getent group ${group}`); return r.code === 0 ? Number(r.stdout.split(":")[2]) : null; };
const live = (t) => {
  const why = needs({ linux: true });
  if (why) { t.skip(`${why}. On a Mac, read the README and the recorded run in results.md.`); return false; }
  if (!groups("lnx-c13-maya")) assert.fail("There is no user lnx-c13-maya. Run setup.sh first: sudo bash challenges/challenge-13-permissions-office/part-1-the-office/setup.sh");
  return true;
};

test("office.sh: no 777, -aG for maya, setgid 2770, read only for lee, a rule with its argument, find for the printing tree", () => {
  const text = code.join("\n");
  assert.doesNotMatch(text, /\b0?777\b/, "office.sh still sets 777 on the designs folder. Every user on the machine could change the team's files. Use 2770.");
  const usermod = code.filter((l) => /\busermod\b/.test(l));
  assert.ok(usermod.length > 0, "office.sh has no usermod line. Mission 1: add lnx-c13-maya to lnx-c13-designers.");
  for (const l of usermod) assert.match(l, /\s-a(G|\s)|\s-aG\b|--append/, `"${l.trim()}" has no -a, so it would take lnx-c13-printers away from maya. Use usermod -aG.`);
  assert.match(text, /useradd\s[^\n]*-m\b[^\n]*lnx-c13-tomas|useradd\s[^\n]*lnx-c13-tomas[^\n]*-m\b/, "office.sh does not create lnx-c13-tomas with -m. Without it Ubuntu makes no home folder.");
  assert.match(text, /chown\s+root:lnx-c13-designers\s+\/srv\/lnx-c13-office\/designs/, "office.sh does not give the designs folder to root:lnx-c13-designers with chown.");
  assert.match(text, /chmod\s+2770\s+\/srv\/lnx-c13-office\/designs/, "office.sh does not set mode 2770 on the designs folder: setgid, rwx for owner and group, nothing for others.");
  assert.match(text, /setfacl\s+-m\s+u(ser)?:lnx-c13-lee:r(--)?\s+\/srv\/lnx-c13-office\/reports\/q3\.txt/, "office.sh does not give lnx-c13-lee read only on q3.txt with setfacl -m u:lnx-c13-lee:r. Do not add w, and do not use g:.");
  const rule = (text.match(/^rule='([^']*)'/m) ?? [])[1] ?? "";
  assert.doesNotMatch(rule, /TODO/, "The sudoers rule is still TODO. Mission 4: who, on which hosts, as whom, which command.");
  assert.doesNotMatch(rule, /NOPASSWD:\s*ALL|\)\s*ALL\s*$/, `The rule "${rule}" allows every command. Name only /usr/local/bin/lnx-c13-print-queue restart.`);
  assert.match(rule, /^lnx-c13-tomas\s+ALL\s*=\s*\(root\)\s+\/usr\/local\/bin\/lnx-c13-print-queue\s+\S/, `The rule "${rule}" should start lnx-c13-tomas ALL=(root) /usr/local/bin/lnx-c13-print-queue, with the full path.`);
  assert.match(rule, /\/usr\/local\/bin\/lnx-c13-print-queue\s+restart\s*$/, `The rule "${rule}" does not end with the argument restart. With no argument, every argument is allowed.`);
  assert.doesNotMatch(text, /chmod\s+-R\s+[0-7]{3,4}\s+\/srv\/lnx-c13-office\/printing/, "office.sh sets one mode on the whole printing tree with chmod -R, so every file gets an x. Mission 5: use find with -type d for 2775, then with -type f for 664.");
  assert.match(text, /find\s+\/srv\/lnx-c13-office\/printing\b[^\n]*-type\s+d\b[^\n]*chmod\s+2775\b/, "office.sh does not set the folders of /srv/lnx-c13-office/printing to 2775 with find -type d -exec chmod 2775 {} +.");
  assert.match(text, /find\s+\/srv\/lnx-c13-office\/printing\b[^\n]*-type\s+f\b[^\n]*chmod\s+0?664\b/, "office.sh does not set the files of /srv/lnx-c13-office/printing to 664 with find -type f -exec chmod 664 {} +.");
});

test("mission 1: maya is in designers and printers, and tomas exists with a home and bash", (t) => {
  if (!live(t)) return;
  const maya = groups("lnx-c13-maya");
  assert.ok(maya.includes("lnx-c13-designers"), "lnx-c13-maya is not in lnx-c13-designers. Run office.sh again with sudo, and check with id lnx-c13-maya.");
  assert.ok(maya.includes("lnx-c13-printers"), "lnx-c13-maya lost lnx-c13-printers. usermod -G replaced her groups; give it back with sudo usermod -aG lnx-c13-printers lnx-c13-maya.");
  const tomas = groups("lnx-c13-tomas");
  assert.ok(tomas, "There is no user lnx-c13-tomas. Mission 1: useradd with -m, -s /bin/bash and -G lnx-c13-designers.");
  assert.ok(tomas.includes("lnx-c13-designers"), "lnx-c13-tomas is not in lnx-c13-designers.");
  const pw = run("getent passwd lnx-c13-tomas").stdout.trim().split(":");
  assert.ok(fs.existsSync(pw[5] ?? "/nonexistent"), `lnx-c13-tomas has no home folder at ${pw[5]}. Make him again with useradd -m.`);
  assert.equal(pw[6], "/bin/bash", `lnx-c13-tomas has the shell ${pw[6]}. Give him /bin/bash with -s.`);
  writeFact("c13.p1.maya_groups_count", maya.length);
});

test("mission 2: /srv/lnx-c13-office/designs is 2770, owned by root and lnx-c13-designers", (t) => {
  if (!live(t)) return;
  const dir = "/srv/lnx-c13-office/designs";
  assert.ok(fs.existsSync(dir), `${dir} does not exist. Run office.sh with sudo.`);
  const st = fs.statSync(dir);
  const mode = (st.mode & 0o7777).toString(8);
  assert.equal(st.mode & 0o007, 0, `${dir} is ${mode}: others have rights. The last digit must be 0.`);
  assert.ok(st.mode & 0o2000, `${dir} is ${mode}: no setgid, so new files get their maker's group. Put a 2 in front.`);
  assert.equal(mode, "2770", `${dir} is ${mode}; it should be 2770.`);
  assert.equal(st.uid, 0, `${dir} is not owned by root. Run chown root:lnx-c13-designers on it.`);
  assert.equal(st.gid, gid("lnx-c13-designers"), `${dir} does not have the group lnx-c13-designers.`);
  writeFact("c13.p1.designs_mode_octal", mode);
});

test("mission 3: lnx-c13-lee has read only on q3.txt through his own ACL entry", (t) => {
  if (!live(t)) return;
  const file = "/srv/lnx-c13-office/reports/q3.txt";
  const r = run(`getfacl -p "${file}"`);
  assert.equal(r.code, 0, `getfacl failed: ${r.stderr.trim()}. On Ubuntu, install it with sudo apt install acl.`);
  assert.match(r.stdout, /^other::---$/m, "Others can read q3.txt now. Take it away with sudo chmod o-r, and give lee his own entry instead.");
  assert.doesNotMatch(r.stdout, /^user:lnx-c13-lee:rw/m, "lnx-c13-lee may change the report. Give him r alone.");
  assert.match(r.stdout, /^user:lnx-c13-lee:r--/m, "There is no entry user:lnx-c13-lee:r-- on q3.txt. Mission 3: setfacl -m u:lnx-c13-lee:r.");
  assert.ok(!groups("lnx-c13-lee").includes("lnx-c13-managers"), "lnx-c13-lee is in lnx-c13-managers, which gives him every right of that group. Remove him with sudo gpasswd -d lnx-c13-lee lnx-c13-managers.");
});

test("mission 4: /etc/sudoers.d/lnx-c13-tomas exists, mode 440, owned by root, and tomas is not in sudo", (t) => {
  if (!live(t)) return;
  const file = "/etc/sudoers.d/lnx-c13-tomas";
  let st;
  try { st = fs.statSync(file); } catch (e) {
    assert.fail(e.code === "ENOENT" ? `${file} does not exist. Run office.sh with sudo; it installs the rule after visudo checks it.` : `cannot look at ${file} (${e.code}). Check with: sudo ls -l ${file}`);
  }
  assert.equal((st.mode & 0o777).toString(8), "440", `${file} has mode ${(st.mode & 0o777).toString(8)}. sudoers files must be 440.`);
  assert.equal(st.uid, 0, `${file} is not owned by root.`);
  assert.ok(!(groups("lnx-c13-tomas") ?? []).includes("sudo"), "lnx-c13-tomas is in the group sudo, which lets him run every command. Remove him with sudo gpasswd -d lnx-c13-tomas sudo.");
});

test("mission 5: every folder under /srv/lnx-c13-office/printing is 2775 and every file 664", (t) => {
  if (!live(t)) return;
  const top = "/srv/lnx-c13-office/printing";
  assert.ok(fs.existsSync(top), `${top} does not exist. Run setup.sh again with sudo; it makes the tree.`);
  const wrong = [];
  let folders = 0;
  let files = 0;
  const walk = (p) => {
    const st = fs.lstatSync(p);
    const mode = (st.mode & 0o7777).toString(8);
    if (st.isDirectory()) {
      folders += 1;
      if (mode !== "2775") wrong.push(`${p} is a folder with mode ${mode}, not 2775`);
      let names;
      try { names = fs.readdirSync(p); } catch (e) { wrong.push(`cannot look inside ${p} (${e.code}), so its mode keeps you out`); return; }
      for (const n of names) walk(path.join(p, n));
    } else if (st.isFile()) {
      files += 1;
      if (mode !== "664") wrong.push(`${p} is a file with mode ${mode}, not 664${st.mode & 0o111 ? ", and it has an x" : ""}`);
    }
  };
  walk(top);
  assert.deepEqual(wrong, [], `Mission 5 is not done. Fix with find ${top} -type d -exec chmod 2775 {} + and find ${top} -type f -exec chmod 664 {} +, run with sudo:\n  ${wrong.join("\n  ")}`);
  assert.ok(folders >= 4 && files >= 3, `${top} has ${folders} folders and ${files} files; setup.sh made 4 and 3. Run setup.sh again with sudo.`);
  writeFact("c13.p1.printing_paths_count", folders + files);
});
