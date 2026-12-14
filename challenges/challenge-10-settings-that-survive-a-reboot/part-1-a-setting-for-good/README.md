# Challenge 10, part 1: a setting for good

A dev server that watches your files, such as `npm run dev` or `node --watch`, asks the kernel for one inotify watch per file or folder. When the kernel's limit is reached, Node.js stops with `Error: ENOSPC: System limit for number of file watchers reached`. The fix you find on a forum is one `sysctl -w` line, and it works until the next restart. In this part you make the same change twice: once for now, and once in a file the machine reads at every boot.

## The idea

A kernel setting is a file under `/proc/sys`. `sysctl fs.inotify.max_user_watches` reads `/proc/sys/fs/inotify/max_user_watches`, and `sudo sysctl -w` writes it (sysctl(8)). That write lives in the kernel's memory only, so a restart brings back the kernel's own default. For this limit the default is 1 percent of memory, counted in watches and kept between 8,192 and 1,048,576 (`fs/notify/inotify/inotify_user.c` in the Linux source), so yours depends on your machine.

The forum says 524288, but on a large machine the default is already 1,048,576, and a limit you set from a forum number can be lower than the one you had, which would make the dev server worse. So this part asks for 2097152 (twice the highest default). That is above any default, so the change can only raise the limit. Step 2 saves your own value so you can see that.

To keep it, you write the setting into a file in `/etc/sysctl.d/`. At boot, `systemd-sysctl.service` reads every `.conf` file there and in `/usr/lib/sysctl.d/`, sorted by file name, and a later file wins over an earlier one (sysctl.d(5)). `sudo sysctl --system` reads the same files now, without a restart (sysctl(8)). The file holds lines such as `name = value`, not commands.

## What is wrong with the starter

`90-lnx-c10.conf` in this folder holds the forum's command, with our bigger number, `sysctl -w fs.inotify.max_user_watches=2097152`. That is a line for the shell. In a sysctl file, the whole line before the `=` is read as the name of a setting, and no setting is called `sysctl -w fs.inotify.max_user_watches`. Make it one `key = value` line.

## Steps

Run every command from the root of your repository. Each `sudo` line changes one kernel setting or one file in `/etc/sysctl.d`, and the undo at the end puts both back.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-1-a-setting-for-good/test.mjs` | `pass 0`, `fail 5`; the first message says the line is not a key = value pair |
| 2 | `mkdir -p sandbox/c10 && sysctl -n fs.inotify.max_user_watches \| tee sandbox/c10/old-max-user-watches.txt` | one number, the value now, for example `62686`; it is saved for the undo |
| 3 | `cat /proc/sys/fs/inotify/max_user_watches` | the same number: the name and the file are one setting |
| 4 | `sudo sysctl -w fs.inotify.max_user_watches=2097152` | `fs.inotify.max_user_watches = 2097152` |
| 5 | `nano challenges/challenge-10-settings-that-survive-a-reboot/part-1-a-setting-for-good/90-lnx-c10.conf` | replace the last line with `fs.inotify.max_user_watches = 2097152`, save with Ctrl+O, quit with Ctrl+X |
| 6 | `sudo cp challenges/challenge-10-settings-that-survive-a-reboot/part-1-a-setting-for-good/90-lnx-c10.conf /etc/sysctl.d/` | nothing |
| 7 | `sudo sysctl --system \| grep -E 'lnx-c10\|max_user_watches'` | `* Applying /etc/sysctl.d/90-lnx-c10.conf ...` and `fs.inotify.max_user_watches = 2097152` |
| 8 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-1-a-setting-for-good/test.mjs` | `pass 5`, `fail 0` |
| 9 | Optional: restart (VM: `sudo reboot`; WSL2: `wsl --shutdown` in PowerShell, wait about 8 seconds, open Ubuntu), then `sysctl fs.inotify.max_user_watches` | `2097152`, with no `sysctl -w` this time |

Step 4 is "for now" and steps 5 to 7 are "for good". You need both only because you want the new value before the next boot.

## What the test checks

| Test | Checks |
|---|---|
| your file | `90-lnx-c10.conf` in this folder has only comments and one line `fs.inotify.max_user_watches = 2097152` (this test runs on any machine) |
| installed | `/etc/sysctl.d/90-lnx-c10.conf` exists and is the same as your file |
| live value | `/proc/sys/fs/inotify/max_user_watches` is 2097152 |
| nothing later wins | no `.conf` file that sorts after yours in `/etc/sysctl.d`, `/run/sysctl.d`, `/usr/local/lib/sysctl.d`, `/usr/lib/sysctl.d` or `/lib/sysctl.d`, and not `/etc/sysctl.conf`, sets the same name to another value |
| the undo | `sandbox/c10/old-max-user-watches.txt` holds one number |

A test cannot restart your machine. It checks the two things a restart depends on: the file that will be read at boot, with nothing after it that undoes it, and the value the kernel holds now. Step 9 is the real proof, and you may run the test again after it.

## Where each number comes from

`c10.p1.watches_count` is the live value from `/proc/sys` (2097152). `c10.p1.old_watches_count` is the number you saved in step 2.

## Undo

```bash
sudo rm /etc/sysctl.d/90-lnx-c10.conf
sudo sysctl -w fs.inotify.max_user_watches="$(cat sandbox/c10/old-max-user-watches.txt)"
```

The first line stops the next boot from setting it; the second puts the old value back now. `bash toolkit/cleanup.sh 10` removes only `sandbox/c10`, so run these two lines first.

## Runs on

WSL2 and a Linux virtual machine. On WSL2, the file is read at boot only when systemd is on (`ps -p 1 -o comm=` prints `systemd`); without it, step 7 still works for now. All Linux on WSL2 share one kernel, so the setting reaches every distribution you run there. A Codespace is a container that may not change the kernel, and macOS has no `/proc/sys`: there only the first test runs, and the rest skip.
