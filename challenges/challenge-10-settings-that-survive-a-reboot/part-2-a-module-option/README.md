# Challenge 10, part 2: a module option

Some of the kernel is not loaded until something needs it. Those parts are kernel modules, and a module can take options when it loads, such as how many devices to make. An option you type on the `modprobe` line is gone after the next boot, like `sysctl -w` in part 1. An option in `/etc/modprobe.d/` is used every time the module loads. In this part you give one harmless module an option for good, and you meet the mistake that makes an option do nothing at all.

## The idea

The module is `dummy`, the kernel's dummy network driver: a network device that "discards all packets sent to it" (its `modinfo` description). Nothing uses it on a normal machine, it touches no real network card, and removing it removes its devices. When it loads it makes `numdummies` devices, called `dummy0`, `dummy1` and so on. The kernel's default is 1 (`drivers/net/dummy.c` in the Linux source), but Ubuntu's `/usr/lib/modprobe.d/systemd.conf` sets it to 0, and your file name starts with `zz-` so that it is read after that file. It is a module, not built in, both on Ubuntu 24.04's own kernel (`CONFIG_DUMMY` is `m` in Ubuntu's kernel configuration) and on WSL2's kernel (`config-wsl` in Microsoft's WSL2-Linux-Kernel repository).

A line `options dummy numdummies=2` in a `.conf` file in `/etc/modprobe.d/` makes `modprobe` add that option "every time it is inserted into the kernel" (modprobe.d(5)). The kernel checks the option's name, not `modprobe`. A name it does not know is skipped with one line in the kernel's log, `dummy: unknown parameter '...' ignored` (`kernel/module/main.c`), and the module loads anyway. So a typo fails silently unless you read `dmesg`.

## What is wrong with the starter

`zz-lnx-c10.conf` says `options dummy numdummy=2`. dummy has no option called `numdummy`. The steps make you load it as it is and find the line in the kernel's log first.

## Steps

Run every command from the root of your repository.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-2-a-module-option/test.mjs` | `pass 1`, `fail 4`: modinfo finds dummy, and the first message names the wrong option |
| 2 | `modinfo -p dummy` | `numdummies:Number of dummy pseudo devices (int)`: the real name of the option |
| 3 | `lsmod \| grep dummy` | nothing: dummy is not loaded yet |
| 4 | `sudo cp challenges/challenge-10-settings-that-survive-a-reboot/part-2-a-module-option/zz-lnx-c10.conf /etc/modprobe.d/ && sudo modprobe dummy` | nothing |
| 5 | `ls /sys/class/net` then `sudo dmesg \| grep dummy \| tail -n 1` | no `dummy0`: on Ubuntu 24.04 `/usr/lib/modprobe.d/systemd.conf` sets `numdummies=0`, so the module loads with no device. Then `dummy: unknown parameter 'numdummy' ignored` |
| 6 | Fix the line in this folder to `options dummy numdummies=2`, then copy it again: `sudo cp challenges/challenge-10-settings-that-survive-a-reboot/part-2-a-module-option/zz-lnx-c10.conf /etc/modprobe.d/` | nothing |
| 7 | `sudo modprobe -r dummy && sudo modprobe dummy` | nothing: an option counts only when the module loads, so unload it and load it again |
| 8 | `ls /sys/class/net` and `lsmod \| grep dummy` | `dummy0` and `dummy1`, and one line for dummy |
| 9 | `modprobe --show-depends dummy` | `insmod /lib/modules/.../dummy.ko numdummies=0 numdummies=2`: what modprobe will pass at every load. `systemd.conf` gives the first, your file the second, and the last one wins |
| 10 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-2-a-module-option/test.mjs` | `pass 5`, `fail 0` |

`dmesg` needs `sudo` on Ubuntu, because Ubuntu's kernel keeps its log from ordinary users (`CONFIG_SECURITY_DMESG_RESTRICT`). `journalctl -k` shows the same lines if your user is in the `adm` group.

## What the test checks

| Test | Checks |
|---|---|
| your file | `zz-lnx-c10.conf` in this folder has one line, `options dummy numdummies=2` (this test runs on any machine) |
| modinfo | `modinfo -F parm dummy` lists `numdummies`, so the module exists on this kernel |
| installed | `/etc/modprobe.d/zz-lnx-c10.conf` exists and is the same as your file |
| modprobe reads it | `modprobe --show-depends dummy`, a dry run that needs no `sudo`, prints an `insmod` line with `numdummies=2` |
| devices | dummy is in `/proc/modules` (what `lsmod` reads) and `/sys/class/net` has exactly `dummy0` and `dummy1` |

A test cannot restart your machine. After a restart dummy is not loaded until something loads it, and the option is used then, which the `modprobe` test proves without a restart. To load it at every boot as well, a file `/etc/modules-load.d/lnx-c10.conf` with the one word `dummy` would do it (modules-load.d(5)); this part does not need it.

## Where each number comes from

`c10.p2.dummy_count` is the number of `dummyN` entries in `/sys/class/net` (2). `c10.p2.option_text` is the option modprobe passes (`numdummies=2`).

## Undo

```bash
sudo modprobe -r dummy
sudo rm /etc/modprobe.d/zz-lnx-c10.conf
```

The first line removes the module and its two devices now; the second stops the option for any later load.

## Runs on

A Linux virtual machine with Ubuntu 24.04, and WSL2 from version 2.5.1, which ships the kernel's modules on a virtual disk (WSL release notes, 2.5.1). If `modinfo dummy` says `not found` on WSL2, run `wsl --update` in PowerShell. A Codespace may not load modules into its host's kernel, and macOS has no Linux modules: there only the first test runs.
