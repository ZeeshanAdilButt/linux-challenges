# Reference run: challenge 10, part 2

**Constructed from the documented output format, not recorded. To be re-recorded on Ubuntu 24.04.** Modules need Linux, and the course author had no Linux machine. The user `amina` (UID 1000) on `amina-laptop`, WSL2 version 2.6 with Ubuntu 24.04 and kernel `6.6.87.2-microsoft-standard-WSL2`, is made up. WSL2's 6.6 kernel is built with uncompressed modules (`CONFIG_MODULE_COMPRESS_NONE=y` in `config-wsl`); on Ubuntu's own kernel the file is `dummy.ko.zst` (`CONFIG_MODULE_COMPRESS_ZSTD=y`). The formats follow modinfo(8), modprobe(8) and lsmod(8) of kmod 31, and the kernel's warning text is from `kernel/module/main.c`. Rows 5, 9 and 11 were recorded on 2026-12-13 on Ubuntu 24.04.5 in WSL2; the marked rows stay constructed.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-2-a-module-option/test.mjs` | `✖ lnx-c10.conf has one line: options dummy numdummies=2` / `✔ modinfo finds the dummy module and its numdummies option` / ... / `ℹ pass 1` / `ℹ fail 4` | constructed |
| 2 | `modinfo -p dummy` | `numdummies:Number of dummy pseudo devices (int)` | constructed; the description is `MODULE_PARM_DESC` in `drivers/net/dummy.c` |
| 3 | `lsmod \| grep dummy` | (nothing) | constructed; grep exits 1 |
| 4 | `sudo cp challenges/challenge-10-settings-that-survive-a-reboot/part-2-a-module-option/zz-lnx-c10.conf /etc/modprobe.d/ && sudo modprobe dummy` | (nothing) | constructed; the starter file, with `numdummy=2` |
| 5 | `ls /sys/class/net` | `docker0 eth0 lo` | recorded on Ubuntu 24.04.5 in WSL2, 2026-12-13; no `dummy0`, because `systemd.conf` sets `numdummies=0` |
| 6 | `sudo dmesg \| tail -n 1` | `[ 1204.318842] dummy: unknown parameter 'numdummy' ignored` | constructed; the module loaded anyway |
| 7 | (fix the line to `options dummy numdummies=2`, copy it again) | (nothing) | |
| 8 | `sudo modprobe -r dummy && sudo modprobe dummy` | (nothing) | constructed |
| 9 | `ls /sys/class/net` | `docker0 dummy0 dummy1 eth0 lo` | recorded, same machine and day (docker0 belongs to Docker there) |
| 10 | `lsmod \| grep dummy` | `dummy                  12288  0` | constructed; name, size in bytes, used by 0 |
| 11 | `modprobe --show-depends dummy` | `insmod /lib/modules/6.6.87.2-microsoft-standard-WSL2/kernel/drivers/net/dummy.ko numdummies=0 numdummies=2 ` | recorded; a dry run, no sudo; the line ends with a space; the last value wins |
| 12 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-2-a-module-option/test.mjs` | five `✔` lines / `ℹ pass 5` / `ℹ fail 0` | constructed |

Facts written by the test: `c10.p2.option_text = numdummies=2`, `c10.p2.dummy_count = 2`.
