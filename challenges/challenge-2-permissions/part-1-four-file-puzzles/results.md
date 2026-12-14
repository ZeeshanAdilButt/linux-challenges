# Reference run: challenge 2, part 1

Steps 1 to 11 were **recorded on macOS 26.6 with bash 3.2.57 on 2026-11-15**, in a scratch copy of the repository. `ls -ln` shows the owner and group as numbers (501 and 20, a Mac user and the group `staff`); on Ubuntu `ls -l` shows names, such as `amina amina`, and the numbers are usually 1000 and 1000. The `@` after the mode is a macOS mark for extended attributes; Ubuntu shows no `@`.

Steps 12 to 18 (puzzle 4) are **constructed from the documented output format, not recorded**, with the made-up user `amina` on `amina-laptop`. To be re-recorded on Ubuntu 24.04.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `node --test challenges/challenge-2-permissions/part-1-four-file-puzzles/test.mjs` | `✖ puzzle 1: report.sh runs, and only its owner gained a bit` / `✖ puzzle 2: secrets.env is for its owner only` / `✖ puzzle 3: you may enter notes and read today.txt` / `ℹ pass 3` / `ℹ fail 3` / `ℹ skipped 1` | recorded; the starter `fix.sh` has only TODO lines; puzzle 4 skips on macOS |
| 2 | `bash challenges/challenge-2-permissions/part-1-four-file-puzzles/setup.sh` | `made report.sh        -rw-r--r--  puzzle 1: run it with ./report.sh` / `made secrets.env      -rw-r--r--  puzzle 2: a secret the app reads` / `made notes            drw-r--r--  puzzle 3: try ls notes, then cat notes/today.txt` / `made save-note.sh     -rw-r--r--  puzzle 4: the README says how to break it on purpose` / `made keep.txt         -rw-r--r--  not a puzzle` / `puzzles ready in sandbox/c2/puzzles` | recorded |
| 3 | `cd sandbox/c2/puzzles && ls -ln` | `-rw-r--r--@ 1 501  20   80 Nov 15 19:54 keep.txt` / `drw-r--r--@ 3 501  20   96 Nov 15 19:54 notes` / `-rw-r--r--@ 1 501  20   51 Nov 15 19:54 report.sh` / `-rw-r--r--@ 1 501  20  282 Nov 15 19:54 save-note.sh` / `-rw-r--r--@ 1 501  20   38 Nov 15 19:54 secrets.env` | recorded; the first line, `total 32`, is left out |
| 4 | `./report.sh` | `bash: ./report.sh: Permission denied` (exit status 126) | recorded; no x for anyone |
| 5 | `chmod u+x report.sh && ./report.sh` | `report: the script runs` | recorded; the mode is now `-rwxr--r--`, 744 |
| 6 | `chmod 600 secrets.env && ls -ln secrets.env` | `-rw-------@ 1 501  20  38 Nov 15 19:54 secrets.env` | recorded |
| 7 | `ls notes` | `ls: fts_read: Permission denied` / `today.txt` (exit status 1) | recorded; r on the folder lists the name; Ubuntu prints a different error line |
| 8 | `cat notes/today.txt` | `cat: notes/today.txt: Permission denied` | recorded; no x on the folder, so the path cannot pass through it |
| 9 | `chmod u+x notes && cat notes/today.txt` | `buy milk` | recorded |
| 10 | `ls -ln` | `-rw-r--r--@ 1 501  20   80 Nov 15 19:54 keep.txt` / `drwxr--r--@ 3 501  20   96 Nov 15 19:54 notes` / `-rwxr--r--@ 1 501  20   51 Nov 15 19:54 report.sh` / `-rw-r--r--@ 1 501  20  282 Nov 15 19:54 save-note.sh` / `-rw-------@ 1 501  20   38 Nov 15 19:54 secrets.env` | recorded; three bits changed in all, `keep.txt` and `save-note.sh` did not |
| 11 | `node --test challenges/challenge-2-permissions/part-1-four-file-puzzles/test.mjs` (with the three fixes in `fix.sh`) | `ℹ pass 6` / `ℹ fail 0` / `ℹ skipped 1` | recorded; facts `c2.p1.script_mode_octal` 744, `c2.p1.secret_mode_octal` 600, `c2.p1.folder_mode_octal` 744 |
| 12 | `sudo bash save-note.sh 'first note'` | `[sudo] password for amina:` / `saved: first note` | constructed; the folder `data` is made by root |
| 13 | `bash save-note.sh 'second note'` | `save-note.sh: line 6: data/notes.log: Permission denied` | constructed; line 6 is the `printf ... >> data/notes.log` line |
| 14 | `ls -ld data data/notes.log` | `drwxr-xr-x 2 root root 4096 Nov 15 10:12 data` / `-rw-r--r-- 1 root root   32 Nov 15 10:12 data/notes.log` | constructed; 32 bytes is one line of 20 + 1 + 10 characters and a newline |
| 15 | `sudo chown -R "$USER": data` | (nothing) | constructed; `$USER` is `amina`, and the colon gives her login group `amina` |
| 16 | `ls -ld data data/notes.log` | `drwxr-xr-x 2 amina amina 4096 Nov 15 10:12 data` / `-rw-r--r-- 1 amina amina   32 Nov 15 10:12 data/notes.log` | constructed; chown does not change the time |
| 17 | `bash save-note.sh 'second note' && cat data/notes.log` | `saved: second note` / `2026-11-15T10:12:03Z first note` / `2026-11-15T10:14:41Z second note` | constructed |
| 18 | `node --test challenges/challenge-2-permissions/part-1-four-file-puzzles/test.mjs` | `ℹ pass 7` / `ℹ fail 0` / `ℹ skipped 0` | constructed; adds `c2.p1.data_owner_name` amina and `c2.p1.notes_lines_count` 2 |
