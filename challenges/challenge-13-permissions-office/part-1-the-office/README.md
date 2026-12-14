# Challenge 13: the users and permissions office

Corner Books has a design team now. Two people need a team group and a shared folder, an outside accountant needs to read one report, the person who looks after the printer must be able to restart the print queue as root, and the printer team's old folder came back from a backup with mixed modes. A forum would say `chmod 777` and "add him to sudo". This part asks for the least access that does each job, and proves it. It is the same scenario as the desktop lab "The users and permissions office" (`linux-lab-permissions-office`), on your own Linux.

## The idea

Nothing here is new. `usermod -aG` adds a group and keeps the others; without `-a` it replaces them. A folder with mode `2770` gives the group everything and others nothing, and the setgid bit, the `2`, makes every new file in it take the folder's group. An ACL entry, `setfacl -m u:NAME:r FILE`, gives one more person read access without a new group. A sudoers rule in its own file in `/etc/sudoers.d`, checked by `visudo`, allows one command with its arguments. And a whole tree gets two modes, one for folders and one for files, with `find -type d -exec chmod` and `find -type f -exec chmod`, because `chmod -R` with one mode gives every file an x. Chapters 4.3 to 4.6 teach each one, and chapter 5.3 the tree.

## The safety rules, and why this part needs sudo

Users, groups, `/srv` and `/etc/sudoers.d` belong to root, so `setup.sh`, `office.sh` and `undo.sh` run with `sudo`. They make and remove only names that start with `lnx-c13-`:

| Made by | What | Undo |
|---|---|---|
| `setup.sh` | groups `lnx-c13-printers`, `lnx-c13-managers`; users `lnx-c13-maya`, `lnx-c13-lee`; `/srv/lnx-c13-office/reports/q3.txt`; `/usr/local/bin/lnx-c13-print-queue`; the tree `/srv/lnx-c13-office/printing` | `undo.sh` |
| `office.sh` (yours) | group `lnx-c13-designers`; user `lnx-c13-tomas`; `/srv/lnx-c13-office/designs`; an ACL entry; `/etc/sudoers.d/lnx-c13-tomas`; new modes in the printing tree | `undo.sh` |

Read each script before you run it with `sudo`. `undo.sh` prints each thing it removes. A broken sudoers file stops `sudo` for everyone, which is why `office.sh` checks the rule with `visudo -c -f` before it installs it. The test never calls `sudo`.

## Steps

Run every command from the root of your repository, `~/linux-challenges`. P stands for `challenges/challenge-13-permissions-office/part-1-the-office`.

| # | Do this | You should see |
|---|---|---|
| 1 | `cat P/setup.sh`, then `sudo bash P/setup.sh` | seven `made ...` lines and `the office is ready` |
| 2 | Mission 1 by hand: `sudo groupadd lnx-c13-designers`, `sudo usermod -aG lnx-c13-designers lnx-c13-maya`, `sudo useradd -m -s /bin/bash -G lnx-c13-designers lnx-c13-tomas`, then `id lnx-c13-maya` | maya's groups: her own, `lnx-c13-printers` and `lnx-c13-designers` |
| 3 | Mission 2: make `/srv/lnx-c13-office/designs`, `chown root:lnx-c13-designers`, `chmod 2770`, then `sudo -u lnx-c13-maya touch /srv/lnx-c13-office/designs/plan.txt` and `sudo ls -l /srv/lnx-c13-office/designs` | `plan.txt` with the group `lnx-c13-designers` |
| 4 | Mission 3: `sudo setfacl -m u:lnx-c13-lee:r /srv/lnx-c13-office/reports/q3.txt`, then `getfacl /srv/lnx-c13-office/reports/q3.txt` and `sudo -u lnx-c13-lee cat /srv/lnx-c13-office/reports/q3.txt` | `user:lnx-c13-lee:r--`, then the Q3 line |
| 5 | Mission 4: write the rule in `office.sh` (the `rule=` line) and the other commands under each TODO, then `sudo bash P/office.sh` | `parsed OK` for every sudoers file |
| 6 | `sudo -l -U lnx-c13-tomas` | one line: `(root) /usr/local/bin/lnx-c13-print-queue restart` |
| 7 | Mission 5: `sudo find /srv/lnx-c13-office/printing -exec stat -c '%a %n' {} +` to see the mixed modes, then by hand `sudo find /srv/lnx-c13-office/printing -type d -exec chmod 2775 {} +` and `sudo find /srv/lnx-c13-office/printing -type f -exec chmod 664 {} +`; write both under the Mission 5 TODO in `office.sh` in place of the `chmod -R 775` line | `sudo find` and `stat` show `2775` on the 4 folders and `664` on the 3 files |
| 8 | `node --test P/test.mjs` | `pass 6` |
| 9 | When you are done: `sudo bash P/undo.sh` | one `removed ...` line for each name |

`office.sh` must be safe to run twice: the `getent ... ||` and `id ... ||` guards skip what exists already. The starter sets the designs folder to `777` and the printing tree to `chmod -R 775`, the two planted faults the first test finds.

## How the test checks your work

The first test reads `office.sh` and runs everywhere, a Mac too: no `777`, `-aG` on every `usermod`, `useradd -m` for tomas, `chown` and `chmod 2770` for the folder, `setfacl` with `r` alone for lee, a rule for one command with its argument, no `chmod -R` with one mode on the printing tree, and a `find -type d` with 2775 and a `find -type f` with 664. The other five tests read the live machine with `id`, `getent`, `getfacl` and `stat`, as you: the groups of maya and tomas, the mode and owner of the folder, lee's ACL entry, the mode and owner of `/etc/sudoers.d/lnx-c13-tomas`, and the mode of every folder and file under `/srv/lnx-c13-office/printing`. The test cannot read a sudoers file, which is root's alone, so step 6 is your own check of the rule.

## Where each number comes from

| Fact | From |
|---|---|
| `c13.p1.maya_groups_count` | the number of groups `id -nG lnx-c13-maya` prints, 3 when she kept her printer group |
| `c13.p1.designs_mode_octal` | the mode of `/srv/lnx-c13-office/designs`, from `fs.statSync`, `2770` |
| `c13.p1.printing_paths_count` | the folders and files the test walked under `/srv/lnx-c13-office/printing`, 7 (4 folders, 3 files) when nobody added any |

## Runs on

WSL2, a Linux virtual machine, and a Codespace if `sudo` and `useradd` work there. It needs the packages `acl` and `sudo` (`sudo apt install acl`). On macOS the first test runs and the five live tests skip; users and ACLs work differently on a Mac, so read `results.md`.
