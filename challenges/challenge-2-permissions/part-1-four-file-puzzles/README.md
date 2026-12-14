# Challenge 2, part 1: four file puzzles

Your own script says `Permission denied`. A forum answer says `sudo chmod 777`. It would make the error go away, and it would also let every user on the machine change your file. This part gives you four small permission problems, each one real, and asks you to fix each with the smallest change that works: one bit, or one owner, and nothing more.

## The idea

Every file has an owner, a group and nine permission bits: r, w and x for the owner, for the group and for everyone else. `ls -l` shows them as a string such as `-rw-r--r--`. On a file, x means "may be run as a program". On a folder, x means "may be searched": without it you cannot reach anything inside, even a file whose own bits allow it. Only the owner of a file, or root, may change its bits. Only root may give a file to another owner, which is why a file made with `sudo` stays root's until root gives it back.

The smallest fix is the one that adds the missing bit for the right class and changes nothing else. `chmod 777` is never the smallest fix: it adds w for group and others, which no puzzle here needs.

## The safety rules

Everything this part writes is under `sandbox/c2/`. Clean up with `bash toolkit/cleanup.sh 2`. Step 7 uses `sudo` once, on purpose, on one script you read first; the table says what it changes, and step 9 is its undo.

## Steps

Run every command from the root of your repository, `~/linux-challenges`.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-2-permissions/part-1-four-file-puzzles/test.mjs` | `fail 3` (on Linux `fail 4`): nothing is fixed yet |
| 2 | `bash challenges/challenge-2-permissions/part-1-four-file-puzzles/setup.sh` | five `made ...` lines, then `puzzles ready in sandbox/c2/puzzles` |
| 3 | `cd sandbox/c2/puzzles && ls -l` | every file is `-rw-r--r--`, and `notes` is `drw-r--r--` |
| 4 | Puzzle 1: `./report.sh` | `Permission denied`. Find the missing bit, fix it, run it again: `report: the script runs` |
| 5 | Puzzle 2: `ls -l secrets.env` | `-rw-r--r--`: group and others may read the secret. Fix it so only you may read and write it |
| 6 | Puzzle 3: `ls notes`, then `cat notes/today.txt` | the name is listed, but `cat` says `Permission denied`. Fix the folder |
| 7 | Puzzle 4, Linux only. Read it first: `cat save-note.sh`. Then: `sudo bash save-note.sh 'first note'` | `saved: first note`. This is the mistake, made once on purpose: `sudo` makes the folder `data` and the file `data/notes.log`, and both belong to root |
| 8 | `bash save-note.sh 'second note'` | `data/notes.log: Permission denied` |
| 9 | `ls -ld data data/notes.log`, then `sudo chown -R "$USER": data` | first `root root`, then nothing. This changes the owner of `data` and everything in it to you, and it is the undo of step 7 |
| 10 | `bash save-note.sh 'second note'` and `cat data/notes.log` | `saved: second note`, then two lines |
| 11 | `cd ~/linux-challenges` and write your fixes for puzzles 1 to 3 into `fix.sh` in this part's folder, one command each | |
| 12 | `node --test challenges/challenge-2-permissions/part-1-four-file-puzzles/test.mjs` | `pass 7` on Linux; `pass 6` and `skipped 1` on macOS |

In step 9, check the path before you press Enter. `chown -R` changes everything under the path you give it, and one space turns `data` into two paths. The colon after `$USER` with no group name means "and the group becomes that user's login group" (GNU chown; on a Mac, write `"$USER":staff`).

## How the test checks your fixes

The test runs `setup.sh check`, which makes a fresh copy of the puzzles in `sandbox/c2/check`, then runs your `fix.sh` on that copy. So `fix.sh` must work on files it has never seen, which is what a fix in a runbook must do. It checks that `report.sh` runs and that nobody but its owner gained a bit, that `secrets.env` gives group and others nothing, that you can enter `notes`, and that `keep.txt`, `save-note.sh` and the folder itself did not change. `fix.sh` may not use `sudo` or `777`. Puzzle 4 needs `sudo`, so the test checks your own `sandbox/c2/puzzles/data` instead: every file in it belongs to you, none is writable by others, and `notes.log` has at least two lines.

## Where each number comes from

| Fact | From |
|---|---|
| `c2.p1.script_mode_octal` | the mode of `report.sh` after your fix, as three octal digits (`fs.statSync`) |
| `c2.p1.secret_mode_octal` | the mode of `secrets.env` after your fix |
| `c2.p1.folder_mode_octal` | the mode of `notes` after your fix |
| `c2.p1.data_owner_name` | `id -un`, when every file under `data` belongs to you (Linux only) |
| `c2.p1.notes_lines_count` | the number of lines in `data/notes.log` (Linux only) |

## Runs on

Puzzles 1 to 3: WSL2, a Linux virtual machine, a Codespace and macOS. Puzzle 4: WSL2, a virtual machine and a Codespace; the test skips it on macOS, and `results.md` has the run.

On macOS, `ls -l` may show `@` or `+` after the ten characters: `@` means the file has extended attributes, `+` an access list. The owner and group are your user and `staff`, where Ubuntu shows your user and a group with your own name. `ls notes` without x on the folder prints `ls: fts_read: Permission denied` and then the name. On Ubuntu the error line differs (and depends on the `ls` alias), but the name is listed too, because r on a folder is enough to read the names.

If `bash toolkit/cleanup.sh 2` says `Permission denied`, something in `sandbox/c2` is still root's (step 9) or a folder has no x for you (`chmod u+rwx` it first).
