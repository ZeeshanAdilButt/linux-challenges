# Challenge 4, part 1: the script

A backup you cannot trust is worse than no backup, because you stop looking. The script in this folder, `backup.sh`, is the one from chapter 7.1. When the destination folder is missing, `cd` fails, the script carries on, writes the archive in the wrong folder and prints `Backup complete`. It exits 0, so nothing that calls it can tell. This part makes the script stop at the first failure and print where the archive really is.

## The idea

A script keeps going after a failed command unless you tell it to stop. `set -euo pipefail` tells it three things: stop when a command fails (`-e`), stop when a variable was never set (`-u`), and count a pipeline as failed when any part of it fails (`-o pipefail`). Quoting every variable (`"$src"`, not `$src`) keeps a folder name with a space in one piece. And a script that prints its result, the archive path, gives the caller something to check instead of a cheerful word.

## What backup.sh must do

`backup.sh SOURCE DEST` makes a gzip archive of the folder SOURCE inside the folder DEST, named `backup-<name of SOURCE>-<YYYYmmdd>-<HHMMSS>.tar.gz`, prints the absolute path of that archive as its last line, and exits 0. For this part:

1. Keep `#!/usr/bin/env bash` as the first line, and make `set -euo pipefail` the first line of code.
2. Quote every variable and every `$( )`.
3. Do not `cd` into DEST. Turn DEST into an absolute path with `dest_abs=$(cd "$dest" && pwd)` and write the archive to `"$dest_abs/..."`, so the script never writes into the folder it happens to be in.
4. Archive the folder by name: `tar -cf - -C "$(dirname "$src_abs")" "$(basename "$src_abs")" | gzip > "$archive"`. Keep the pipeline: part 2 tests what happens when tar fails inside it.
5. Print the archive path with `echo "$archive"` instead of `Backup complete`.

Part 2 adds the checks for each failure. You may write them now if you like.

## Steps

Run every command from the root of your repository, `~/linux-challenges`, unless the step says otherwise. Steps 4 to 6 run inside `sandbox/c4`, so the archive the old script writes in the wrong place stays inside the sandbox.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-4-backup-script/part-1-the-script/test.mjs` | `pass 2`, `fail 3`: the test fails on purpose |
| 2 | `b="$PWD/challenges/challenge-4-backup-script/part-1-the-script/backup.sh"` | nothing: `b` now holds the full path of the script |
| 3 | `mkdir -p sandbox/c4/notes sandbox/c4/backups && printf 'buy milk\n' > sandbox/c4/notes/todo.txt` | nothing |
| 4 | `cd sandbox/c4` | |
| 5 | `"$b" notes nobackups; echo "exit code: $?"` | `cd: nobackups: No such file or directory`, then `Backup complete` and `exit code: 0` |
| 6 | `ls` | a `backup-notes-....tar.gz` next to `notes`: the archive landed in the wrong folder |
| 7 | Edit `backup.sh` as listed above | |
| 8 | `"$b" notes backups; echo "exit code: $?"` | the full path of the archive, ending in `backups/backup-notes-<date>-<time>.tar.gz`, then `exit code: 0` |
| 9 | `tar -tzf backups/backup-notes-*.tar.gz` | `notes/` and `notes/todo.txt` |
| 10 | `"$b" nobackups-at-all backups; echo "exit code: $?"` | an error and a non-zero exit code: with `set -e` the script now stops |
| 11 | `cd ../.. && node --test challenges/challenge-4-backup-script/part-1-the-script/test.mjs` | `pass 5`, `fail 0` |

## What the test checks

| Test | Checks |
|---|---|
| shebang and line endings | the first line is `#!/usr/bin/env bash` and there is no carriage return |
| may be run as a program | the owner has `x` (fix with `chmod u+x backup.sh`) |
| strict mode | the first line of code is `set -euo pipefail` |
| prints the archive path | exit 0, the last line is an absolute path inside DEST ending in `backup-notes-<8 digits>-<6 digits>.tar.gz`, and the file exists; nothing on stderr |
| the archive holds every file | `tar -tzf` lists `notes/todo.txt`, `notes/ideas.txt` and `notes/2026/november.txt` |

The test makes its own folders in `sandbox/c4/p1` and removes them when it passes.

## Where each number comes from

`c4.p1.files_archived_count` is the number of `.txt` files `tar -tzf` lists in the test's archive (3). `c4.p1.archive_bytes` is the size of that archive on disk, from `fs.statSync`. It changes a little with the gzip on your machine.

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS, `tar` is bsdtar and `date` is BSD date; the script uses only options both accept (`tar -cf - -C`, `tar -tzf`, `date +%Y%m%d-%H%M%S`).
