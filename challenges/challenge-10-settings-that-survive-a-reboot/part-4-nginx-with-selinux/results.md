# Reference run: challenge 10, part 4 (optional)

**Constructed from the documented output format, not recorded. To be re-recorded on Rocky Linux 10 or AlmaLinux 10.** SELinux needs a RHEL-family Linux, and the course author had no such machine. The user `amina` (UID 1000) on a VM called `amina-rocky`, Rocky Linux 10 with SELinux enforcing, nginx from the AppStream repository and Node.js from `dnf install nodejs`, is made up, and so are the PIDs, the audit serial numbers and the times. The formats follow getenforce(8), getsebool(8), setsebool(8), restorecon(8), ausearch(8) and nginx's own messages. Port 3000 is `ntop_port_t` in the Fedora selinux-policy that RHEL builds on (`corenetwork.te.in`).

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `getenforce` | `Enforcing` | constructed; the default on a fresh install |
| 2 | `sudo systemctl enable --now nginx` | `Created symlink '/etc/systemd/system/multi-user.target.wants/nginx.service' → '/usr/lib/systemd/system/nginx.service'.` | constructed |
| 3 | `PORT=3000 node daftar-api/server.mjs &` | `daftar-api 1.0.0 listening on 127.0.0.1:3000 (pid 4127)` | constructed; the line is `server.mjs`'s own |
| 4 | `sudo cp challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/lnx-c10.conf /etc/nginx/conf.d/ && sudo nginx -t && sudo systemctl reload nginx` | `nginx: the configuration file /etc/nginx/nginx.conf syntax is ok` / `nginx: configuration file /etc/nginx/nginx.conf test is successful` | constructed |
| 5 | `curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: lnx-c10.local' http://127.0.0.1/health` | `502` | constructed; nginx answered, daftar-api was not reached |
| 6 | `sudo ausearch -m AVC -ts recent` | `type=AVC msg=audit(1763650212.481:318): avc:  denied  { name_connect } for  pid=3911 comm="nginx" dest=3000 scontext=system_u:system_r:httpd_t:s0 tcontext=system_u:object_r:ntop_port_t:s0 tclass=tcp_socket permissive=0` | constructed; a `time->` line and a `----` line come first |
| 7 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/test.mjs` | `✖ fix-selinux.sh fixes the denial and keeps SELinux on` / ... / `ℹ pass 2` / `ℹ fail 3` | constructed; enforcing and the label pass, the script, the boolean and the page fail |
| 8 | (replace `setenforce 0` with the two lines of the TODO) | (nothing) | |
| 9 | `sudo bash challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/fix-selinux.sh` | (nothing) | constructed; `sudo cp` had given the file `httpd_config_t` already, so restorecon changed nothing |
| 10 | `getsebool httpd_can_network_connect` | `httpd_can_network_connect --> on` | constructed |
| 11 | `curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: lnx-c10.local' http://127.0.0.1/health` | `200` | constructed |
| 12 | `curl -s -H 'Host: lnx-c10.local' http://127.0.0.1/health` | `ok` | constructed; the body is daftar-api's |
| 13 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/test.mjs` | five `✔` lines / `ℹ pass 5` / `ℹ fail 0` | constructed |
| 14 | `kill %1` | (nothing) | constructed; bash prints a `Terminated` line for the job |

Facts written by the test: `c10.p4.selinux_mode_text = Enforcing`, `c10.p4.boolean_text = on`, `c10.p4.proxy_status_code = 200`.
