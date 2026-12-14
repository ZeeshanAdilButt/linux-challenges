# Challenge 10, part 4 (optional): nginx in front of daftar-api, with SELinux enforcing

This part is optional, for learners who aim at Red Hat work or the RHCSA exam. It needs the RHEL-family VM from chapter 2.2, AlmaLinux or Rocky Linux 10, where SELinux is on by default. On Ubuntu, WSL2 or macOS, only the first test runs, and you can follow `results.md` instead.

nginx sits in front of daftar-api and answers `502 Bad Gateway`, though `curl localhost:3000` from your shell works. Chapter 14.5 showed why: SELinux confines nginx, and by default it may not connect to other ports. A forum post says to run `setenforce 0`. That makes the page load and turns off the safety net for every program on the machine. In this part you fix only what was denied, keep SELinux enforcing, and prove the page loads.

## The idea

nginx runs as the SELinux type `httpd_t`. Port 3000 has the type `ntop_port_t` in the policy, and no rule lets `httpd_t` connect to it. The policy has a boolean for a web server that must reach other ports, `httpd_can_network_connect`, off by default. `setsebool -P` turns it on and writes it to disk, so it is "persistent across reboots" (setsebool(8)). Each denial is an `avc: denied` line in the audit log, and `ausearch -m AVC -ts recent` reads the latest.

nginx also reads its config file, which must have the type `httpd_config_t`. `sudo cp` into `/etc/nginx/conf.d/` gives the new file that type from its folder, but `sudo mv` of a file you wrote in your home folder keeps the type `user_home_t`, and nginx may not read it. `restorecon -v FILE` sets the type the policy expects for that path. Your script runs both.

## What is wrong with the starter

`fix-selinux.sh` holds the forum's fix: `setenforce 0`. Do not run it. Replace that line with the two lines its TODO describes.

## Steps

Run every command on the VM, from the root of your `linux-challenges` repository, cloned there as in chapter 2.7.

| # | Do this | You should see |
|---|---|---|
| 1 | `getenforce` | `Enforcing` |
| 2 | `sudo dnf install -y nginx nodejs git` | the packages installed, or `Nothing to do`; `node --version` should be 22 or later |
| 3 | `sudo systemctl enable --now nginx` | a `Created symlink` line |
| 4 | `PORT=3000 node daftar-api/server.mjs &` | `daftar-api 1.0.0 listening on 127.0.0.1:3000 (pid ...)` |
| 5 | `sudo cp challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/lnx-c10.conf /etc/nginx/conf.d/ && sudo nginx -t && sudo systemctl reload nginx` | `syntax is ok` and `test is successful` |
| 6 | `curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: lnx-c10.local' http://127.0.0.1/health` | `502`: nginx answers, but cannot reach daftar-api |
| 7 | `sudo ausearch -m AVC -ts recent` | an `avc:  denied  { name_connect }` line with `comm="nginx"`, `dest=3000` and `tcontext=...ntop_port_t...` |
| 8 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/test.mjs` | the first test fails: the script still has `setenforce 0` |
| 9 | Edit `fix-selinux.sh`: replace `setenforce 0` with `restorecon -v /etc/nginx/conf.d/lnx-c10.conf` and `setsebool -P httpd_can_network_connect on`. Then run `sudo bash challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/fix-selinux.sh` | nothing from `restorecon` if the label was right already; `setsebool -P` takes a few seconds |
| 10 | `getsebool httpd_can_network_connect` | `httpd_can_network_connect --> on` |
| 11 | the `curl` of step 6 again, then `curl -s -H 'Host: lnx-c10.local' http://127.0.0.1/health` | `200`, then `ok` |
| 12 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/test.mjs` | `pass 5`, `fail 0` |
| 13 | `kill %1` | daftar-api stops: it was job 1 of this shell |

The `-H 'Host: lnx-c10.local'` matters: nginx picks the `server` block by the name in the request, and RHEL's own `nginx.conf` has a default block on port 80 for every other name. If step 6 prints `200` already, the boolean was on before you started; read `getsebool httpd_can_network_connect`, turn it off with `sudo setsebool httpd_can_network_connect off`, and see the 502 for yourself.

## What the test checks

| Test | Checks |
|---|---|
| your files | `fix-selinux.sh` has no `setenforce 0` and no `SELINUX=disabled` or `permissive`, and turns `httpd_can_network_connect` on with `setsebool -P`; `lnx-c10.conf` passes requests to `http://127.0.0.1:3000` (this test runs on any machine) |
| enforcing | `getenforce` prints `Enforcing` |
| installed | `/etc/nginx/conf.d/lnx-c10.conf` exists, says the same as your file, and has the type `httpd_config_t` (`stat -c %C`) |
| boolean | `getsebool httpd_can_network_connect` ends in `on` |
| the page | nginx is active, and a request with `Host: lnx-c10.local` to port 80 answers 200; if nothing listens on 3000, the test starts daftar-api and stops it after |

A test cannot restart your machine. After a reboot, the boolean is still on because of `-P`, and SELinux is still enforcing because `/etc/selinux/config` says `SELINUX=enforcing`. To prove it, run `sudo reboot`, start daftar-api again and run the test.

## Where each number comes from

`c10.p4.selinux_mode_text` is what `getenforce` printed (`Enforcing`). `c10.p4.boolean_text` is the last word of `getsebool httpd_can_network_connect` (`on`). `c10.p4.proxy_status_code` is the HTTP status curl got through nginx (200).

## Undo

```bash
sudo setsebool -P httpd_can_network_connect off
sudo rm /etc/nginx/conf.d/lnx-c10.conf
sudo systemctl reload nginx
```

The first line puts the boolean back to its default, off, for good. The other two remove the proxy. nginx itself stays installed; `sudo systemctl disable --now nginx` stops it too.

## Runs on

AlmaLinux 10 or Rocky Linux 10 in a VM, with SELinux enforcing, as chapter 2.2 sets up. Not Ubuntu, which uses AppArmor; not WSL2, where nobody has checked SELinux; not a Codespace or macOS. There only the first test runs and the others skip with a message.
