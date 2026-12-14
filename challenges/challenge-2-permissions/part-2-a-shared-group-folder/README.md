# Challenge 2, part 2: a shared group folder

Two people on one machine need to put files in the same folder: you and a teammate, or your app and a backup job. The quick answer on forums is `chmod 777`, and it works, for every user on the machine, including any program that runs as one of them. The real answer is a group: put the people who need the folder in one group, give the folder to that group, and give everyone else nothing.

## The idea

A file's group is the second name in `ls -l`, and the middle three bits say what members of that group may do. A user can belong to many groups; `/etc/group` lists the members, and `id` shows the groups your current login has. Your login reads its groups once, when it starts, so after you join a group you need a new login before your terminal has it.

One more bit makes a shared folder work: the **setgid bit** on a folder, the `2` in `2770`. Without it, a new file gets the group of the user who made it, and the rest of the team may not read it. With it, every new file inside gets the folder's group. `ls -l` shows it as an `s` where the group's x would be: `drwxrws---`.

The shared folder lives in `/srv`, the usual place for data a machine serves, and not in your home folder. On Ubuntu since 21.10, a home folder is `drwxr-x---` (750), so another user cannot pass through it to reach anything inside, whatever the inner folder allows.

## What this part changes, and the undo

This part needs `sudo`, because only root may add users and groups. `setup-team.sh` prints each change as it makes it:

| Change | Undo |
|---|---|
| a group `lnx-c2-team` | `sudo groupdel lnx-c2-team` |
| a user `lnx-c2-guest`, with no home folder and the shell `/usr/sbin/nologin`, so nobody can log in as it | `sudo userdel lnx-c2-guest` (it also removes the group `lnx-c2-guest` that `useradd` made) |
| you and `lnx-c2-guest` as members of `lnx-c2-team` | removed with the group |
| the folder `/srv/lnx-c2-team` | `sudo rm -r /srv/lnx-c2-team` |

Run the undo in this order when you have finished the part: the folder, the user, then the group. `bash toolkit/cleanup.sh 2` does not remove them yet.

## Steps

Run every command from the root of your repository, `~/linux-challenges`.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-2-permissions/part-2-a-shared-group-folder/test.mjs` | `fail 6` on Linux (`skipped 6` on macOS) |
| 2 | Read the script: `cat challenges/challenge-2-permissions/part-2-a-shared-group-folder/setup-team.sh` | the four changes above, then a `chmod 777` and a TODO |
| 3 | `sudo bash challenges/challenge-2-permissions/part-2-a-shared-group-folder/setup-team.sh` | four lines that start `adding` or `making`, then `drwxrwxrwx ... root root ... /srv/lnx-c2-team` |
| 4 | `getent group lnx-c2-team` | `lnx-c2-team:x:` then a number, then your user name and `lnx-c2-guest` |
| 5 | `id` | your groups, without `lnx-c2-team` yet: this login started before you joined |
| 6 | Fix the TODO in `setup-team.sh`: replace `chmod 777` with two commands that give the folder to the group and set `2770` | |
| 7 | Run step 3 again | the last line is `drwxrws--- ... root lnx-c2-team ... /srv/lnx-c2-team` |
| 8 | Start a new login: open a new terminal window, or log out and in. Then `id` | `lnx-c2-team` is in the list now. If it is not, `newgrp lnx-c2-team` starts one shell that has it |
| 9 | `sudo -u lnx-c2-guest touch /srv/lnx-c2-team/from-guest.txt` | nothing |
| 10 | `ls -l /srv/lnx-c2-team` | `-rw-r--r-- 1 lnx-c2-guest lnx-c2-team ... from-guest.txt`: the guest made it, the team owns it |
| 11 | `node --test challenges/challenge-2-permissions/part-2-a-shared-group-folder/test.mjs` | `pass 6` |
| 12 | The undo, when you are done: see the table above | |

If step 9 made a file before you fixed the folder, its group is `lnx-c2-guest`. Remove it with `sudo rm /srv/lnx-c2-team/from-guest.txt` and make it again after step 7.

## What the test checks

The test never calls `sudo`. It reads `setup-team.sh` (no `777`, and a `chgrp` or `chown` for the group), reads the group with `getent group lnx-c2-team`, checks `/srv/lnx-c2-team` with `fs.statSync` (group `lnx-c2-team`, the setgid bit, `rwx` for the group, nothing for others), checks that your test process has the group (so you logged in again), and checks that `from-guest.txt` belongs to `lnx-c2-guest` and to the group `lnx-c2-team`.

## Where each number comes from

| Fact | From |
|---|---|
| `c2.p2.team_members_count` | the member list in `getent group lnx-c2-team` |
| `c2.p2.shared_mode_octal` | the mode of `/srv/lnx-c2-team`, all four octal digits (`fs.statSync`) |

## Runs on

WSL2, a Linux virtual machine and a Codespace. Not macOS: the Mac has no `useradd` or `groupadd`, and its users come from Open Directory (see the top of `/etc/passwd` on a Mac), so the test skips every check. On a Mac, read `results.md`.
