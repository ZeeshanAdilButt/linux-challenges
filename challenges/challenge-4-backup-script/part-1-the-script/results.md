# Recorded run: challenge 4, part 1

Recorded on macOS 26.6 with bash 3.2.57, bsdtar 3.5.3 and Node.js 26.4.0 on 2026-11-15, in a copy of the repository in a scratch folder. The commands ran in a clean bash with `HOME=/home/amina`; the folder above `sandbox/c4` is shown as `/home/amina/linux-challenges`, and everything else is as printed. On Ubuntu the same commands give the same lines, except that bash names the script by the path you typed and GNU tar words its errors differently.

## The starter

| Command | Output | Note |
|---|---|---|
| `node --test challenges/challenge-4-backup-script/part-1-the-script/test.mjs` | `ℹ pass 2` / `ℹ fail 3` | strict mode, the archive path and the archive contents fail |
| `b="$PWD/challenges/challenge-4-backup-script/part-1-the-script/backup.sh"` | (nothing) | `b` holds the full path of the script |
| `mkdir -p sandbox/c4/notes sandbox/c4/backups && printf 'buy milk\n' > sandbox/c4/notes/todo.txt` | (nothing) | |
| `cd sandbox/c4` | (nothing) | |
| `"$b" notes nobackups; echo "exit code: $?"` | `/home/amina/linux-challenges/challenges/challenge-4-backup-script/part-1-the-script/backup.sh: line 14: cd: nobackups: No such file or directory` / `Backup complete` / `exit code: 0` | the cd failed, the script went on and said it worked |
| `ls` | `backup-notes-20261115-195621.tar.gz` / `backups` / `notes` / `p1` | the archive landed in the folder the script was started from; `p1` is left by the failed test |
| `"$b" notes-old backups; echo "exit code: $?"` | `tar: notes-old: Cannot stat: No such file or directory` / `tar: Error exit delayed from previous errors.` / `Backup complete` / `exit code: 0` | tar failed, gzip did not, so the pipeline counted as a success |
| `ls backups` | `backup-notes-old-20261115-195621.tar.gz` | a file that looks like a backup and holds nothing |

The first failure message of the test, for the starter:

```text
✖ a backup prints the archive path and exits 0
  AssertionError [ERR_ASSERTION]: The last line printed must be the archive path, ending in backup-notes-YYYYmmdd-HHMMSS.tar.gz. It was: Backup complete. Print it with: echo "$archive"
```

## The fixed script

| Command | Output | Note |
|---|---|---|
| `"$b" notes backups; echo "exit code: $?"` | `/home/amina/linux-challenges/sandbox/c4/backups/backup-notes-20261115-195419.tar.gz` / `exit code: 0` | the archive path, absolute, inside DEST |
| `ls backups` | `backup-notes-20261115-195419.tar.gz` | |
| `tar -tzf backups/backup-notes-*.tar.gz` | `notes/` / `notes/ideas.txt` / `notes/todo.txt` | the folder is archived by name |
| `cd ../.. && node --test challenges/challenge-4-backup-script/part-1-the-script/test.mjs` | `ℹ pass 5` / `ℹ fail 0` | |

With only the part 1 changes (strict mode, quotes, absolute paths, no cd into DEST), a missing source already stops the script:

| Command | Output | Note |
|---|---|---|
| `"$b" nobackups-at-all backups; echo "exit code: $?"` | `/home/amina/linux-challenges/challenges/challenge-4-backup-script/part-1-the-script/backup.sh: line 7: cd: nobackups-at-all: No such file or directory` / `exit code: 1` | `set -e` stopped at the failed `src_abs=$(cd "$src" && pwd)` |

Facts written by the test: `c4.p1.files_archived_count = 3`, `c4.p1.archive_bytes = 711`.
