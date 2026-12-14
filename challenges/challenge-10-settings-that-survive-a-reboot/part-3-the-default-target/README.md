# Challenge 10, part 3: the default target

The last thing a boot does is the one setting you never see: systemd, PID 1, starts the default target and everything it pulls in. If someone changes it, the next boot looks different, and nothing tells you why. In this part you read the default target, change it once and set it back, so you know which file holds it. Then you finish a short script that reports three facts about this boot, the numbers you will use to answer "What happens when a Linux machine boots?" at the gate.

## The idea

`default.target` is a link to the target the machine boots into, usually `multi-user.target` on a server and `graphical.target` on a desktop (systemd.special(7)). `systemctl get-default` prints its name. `sudo systemctl set-default NAME` replaces the link `/etc/systemd/system/default.target`, and the change acts at the next boot, not now (systemctl(1)). Chapter 8.5 showed both commands; here you leave evidence of each step in `sandbox/c10`.

systemd also keeps the times of the boot. `systemctl show` with no unit prints the manager's own properties, among them `UserspaceTimestampMonotonic`, when systemd started, and `FinishTimestampMonotonic`, when the default target was reached, both in microseconds since the kernel started. Their difference is the `(userspace)` part of `systemd-analyze`. `systemd-analyze blame` lists the units by how long they took to start, the slowest first (systemd-analyze(1)).

## What is wrong with the starter

`boot-report.sh` has three problems. It reads the default target with `cat`, which follows the link and prints the whole unit file, and on some machines the link is not in `/etc` at all. `userspace_ms` is a `TODO` that prints 0. And it takes the last line of `blame`, which is the fastest unit, not the slowest.

## Steps

Run every command from the root of your repository. Steps 3 and 6 change one link in `/etc/systemd/system`; step 6 puts it back.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-3-the-default-target/test.mjs` | `pass 0`, `fail 4`: the first message says there is no `sandbox/c10/default-before.txt` |
| 2 | `mkdir -p sandbox/c10 && systemctl get-default \| tee sandbox/c10/default-before.txt` | `multi-user.target` or `graphical.target` |
| 3 | `sudo systemctl set-default graphical.target`, or `multi-user.target` if step 2 printed `graphical.target` | `Created symlink /etc/systemd/system/default.target → /usr/lib/systemd/system/graphical.target.`, perhaps after a `Removed` line |
| 4 | `systemctl get-default \| tee sandbox/c10/default-changed.txt` | the target you chose in step 3 |
| 5 | `readlink /etc/systemd/system/default.target` | `/usr/lib/systemd/system/graphical.target`: the whole setting is one link |
| 6 | `sudo systemctl set-default "$(cat sandbox/c10/default-before.txt)"` then `systemctl get-default` | a new link, then the name from step 2 again |
| 7 | `bash challenges/challenge-10-settings-that-survive-a-reboot/part-3-the-default-target/boot-report.sh` | many lines of a unit file, `userspace_ms=0`, and a fast unit |
| 8 | `systemd-analyze` and `systemd-analyze blame --no-pager \| head -n 3` | `Startup finished in ...`, with a `(userspace)` part, and the three slowest units |
| 9 | Fix `boot-report.sh` with `systemctl get-default`, `systemctl show -p NAME --value` and the first line of `blame`, then run it again | three lines: `default_target=`, `userspace_ms=` and `slowest_unit=`, matching step 8 |
| 10 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-3-the-default-target/test.mjs` | `pass 4`, `fail 0` |

Do not choose `rescue.target` or `emergency.target` in step 3. They are for repairs (chapter 14.4): the next boot would stop with a root prompt and no network, and over SSH you could not reach the machine to set it back.

Watch one trap when you fix the script. It runs with `set -o pipefail`, and `head -n 1` stops reading early, so the command before it can be ended by SIGPIPE and the pipe counts as failed. `awk 'NR == 1 {print $NF}'` reads every line and prints the first.

## What the test checks

| Test | Checks |
|---|---|
| saved before | `sandbox/c10/default-before.txt` holds one target name |
| changed once | `sandbox/c10/default-changed.txt` holds `multi-user.target` or `graphical.target`, and not the same as before |
| set back | `systemctl get-default` prints the target you saved before |
| boot-report.sh | three lines; `default_target` matches `get-default`, `userspace_ms` matches `FinishTimestampMonotonic` minus `UserspaceTimestampMonotonic`, divided by 1000, and `slowest_unit` is the first unit of `blame` |

A changed default target acts only at the next boot. This part sets it back before any boot, so it needs no restart, and the test does not check one. If this boot has not finished yet (`FinishTimestampMonotonic=0`), the last test skips and says so.

## Where each number comes from

`c10.p3.default_target_text` is what `get-default` prints after step 6. `c10.p3.userspace_ms` is the userspace part of this boot in milliseconds. `c10.p3.slowest_unit_text` is the first unit in `systemd-analyze blame`.

## Undo

Step 6 is the undo. If you set a target by mistake, run `sudo systemctl set-default multi-user.target` on a server or VM, or `graphical.target` on a desktop.

## Runs on

WSL2 with systemd on, and a Linux virtual machine. On WSL2, `systemd-analyze` shows only a `(userspace)` time, because Windows starts the kernel and the Linux side runs like a container inside the WSL virtual machine (Microsoft Learn, "What is WSL"). The test skips on macOS and in a Codespace, where there is no systemd to ask.
