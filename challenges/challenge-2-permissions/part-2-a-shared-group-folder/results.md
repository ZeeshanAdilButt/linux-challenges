# Reference run: challenge 2, part 2

**Constructed from the documented output format, not recorded.** Users, groups and `/srv` need Linux and `sudo`, and the course author had no Linux machine. The user `amina` (UID 1000) on `amina-laptop` is made up. To be re-recorded on Ubuntu 24.04. The numbers follow the usual Ubuntu order: the first group after the user's own gets 1001, so `lnx-c2-team` is 1001, the user `lnx-c2-guest` is 1001 and its own group is 1002.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `node --test challenges/challenge-2-permissions/part-2-a-shared-group-folder/test.mjs` | `ℹ pass 0` / `ℹ fail 6` | constructed; the first failure says `There is no group lnx-c2-team yet` |
| 2 | `sudo bash challenges/challenge-2-permissions/part-2-a-shared-group-folder/setup-team.sh` (starter) | `[sudo] password for amina:` / `adding group lnx-c2-team` / `adding user lnx-c2-guest (no home folder, no login shell)` / `adding amina and lnx-c2-guest to lnx-c2-team` / `making /srv/lnx-c2-team` / `drwxrwxrwx 2 root root 4096 Nov 15 10:30 /srv/lnx-c2-team` | constructed; 777, and the group is still root |
| 3 | `getent group lnx-c2-team` | `lnx-c2-team:x:1001:amina,lnx-c2-guest` | constructed; name, password placeholder, GID, members |
| 4 | `id` | `uid=1000(amina) gid=1000(amina) groups=1000(amina),4(adm),24(cdrom),27(sudo),30(dip),46(plugdev),100(users)` | constructed; this login started before she joined, so 1001 is missing |
| 5 | `id lnx-c2-guest` | `uid=1001(lnx-c2-guest) gid=1002(lnx-c2-guest) groups=1002(lnx-c2-guest),1001(lnx-c2-team)` | constructed; `id` with a name reads the files, not a login |
| 6 | `sudo bash .../setup-team.sh` (after the fix: `chgrp` and `chmod 2770`) | `adding amina and lnx-c2-guest to lnx-c2-team` / `making /srv/lnx-c2-team` / `drwxrws--- 2 root lnx-c2-team 4096 Nov 15 10:30 /srv/lnx-c2-team` | constructed; the `s` is the setgid bit; others get nothing |
| 7 | `id` (in a new login) | `uid=1000(amina) gid=1000(amina) groups=1000(amina),4(adm),24(cdrom),27(sudo),30(dip),46(plugdev),100(users),1001(lnx-c2-team)` | constructed |
| 8 | `sudo -u lnx-c2-guest touch /srv/lnx-c2-team/from-guest.txt` | (nothing) | constructed |
| 9 | `ls -l /srv/lnx-c2-team` | `total 0` / `-rw-r--r-- 1 lnx-c2-guest lnx-c2-team 0 Nov 15 10:33 from-guest.txt` | constructed; made by the guest, owned by the team because of setgid |
| 10 | `node --test challenges/challenge-2-permissions/part-2-a-shared-group-folder/test.mjs` | `ℹ pass 6` / `ℹ fail 0` | constructed; facts `c2.p2.team_members_count` 2, `c2.p2.shared_mode_octal` 2770 |
| 11 | `sudo rm -r /srv/lnx-c2-team && sudo userdel lnx-c2-guest && sudo groupdel lnx-c2-team` | (nothing) | constructed; the undo |
| 12 | `getent group lnx-c2-team; echo $?` | `2` | constructed; getent exits 2 when the name is not found |
