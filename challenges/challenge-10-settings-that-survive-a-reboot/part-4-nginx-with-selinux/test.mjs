// Challenge 10, part 4 (optional): nginx in front of daftar-api on a RHEL-family VM, with SELinux
// enforcing. The first test reads only your fix-selinux.sh and lnx-c10.conf, so it runs anywhere.
// The others need a RHEL-family VM with SELinux and nginx (Rocky Linux or AlmaLinux 10): they ask
// getenforce, getsebool, stat and systemctl, and load one page through nginx with curl.
// If nothing listens on 127.0.0.1:3000, the last test starts daftar-api itself and stops it after.
// The test never calls sudo and never changes a setting.
// Run: node --test challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isLinux, needs, pick, start, waitForPort } from "../../../toolkit/sh.mjs";
import { writeFact } from "../../../toolkit/facts.mjs";
import { sbin, settingLines, meaning } from "../c10.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = pick(here, "fix-selinux.sh");
const conf = pick(here, "lnx-c10.conf");
const INSTALLED = "/etc/nginx/conf.d/lnx-c10.conf";
const BOOLEAN = "httpd_can_network_connect";
const HOST_NAME = "lnx-c10.local";

/** Why the SELinux tests cannot run here, or null. */
function noSelinux() {
  const linux = needs({ linux: true });
  if (linux) return linux;
  if (sbin("command -v getenforce").code !== 0) {
    return "this optional part needs a RHEL-family VM with SELinux, such as Rocky Linux or AlmaLinux 10 (chapter 2.2). Ubuntu uses AppArmor, so here only the first test runs.";
  }
  return null;
}
const why = noSelinux();

test("fix-selinux.sh fixes the denial and keeps SELinux on", () => {
  const lines = settingLines(fs.readFileSync(script, "utf8"));
  const off = lines.find((l) => /\bsetenforce\s+(0|permissive)\b/i.test(l) || /SELINUX\s*=\s*(disabled|permissive)/i.test(l));
  assert.equal(off, undefined,
    `fix-selinux.sh still has: ${off}. That turns SELinux off for every program, not only nginx. Replace it with the two changes the TODO describes (chapter 14.5).`);
  const bool = lines.find((l) => new RegExp(`^setsebool\\s+.*\\b${BOOLEAN}\\b`).test(l));
  assert.ok(bool, `fix-selinux.sh does not turn on ${BOOLEAN} with setsebool. Read the denial with sudo ausearch -m AVC -ts recent: nginx was refused name_connect to port 3000.`);
  assert.match(bool, /\s-P\b/, `${bool} has no -P, so the boolean is back to off after a reboot. -P writes it to disk (setsebool(8)).`);
  assert.match(bool, /\s(on|1|true)\s*$/, `${bool} does not set the boolean to on.`);
  const proxy = settingLines(fs.readFileSync(conf, "utf8")).find((l) => l.startsWith("proxy_pass"));
  assert.equal(proxy, "proxy_pass http://127.0.0.1:3000;", `lnx-c10.conf should pass requests to daftar-api with: proxy_pass http://127.0.0.1:3000; It has: ${proxy ?? "no proxy_pass line"}`);
});

test("SELinux is enforcing", (t) => {
  if (why) return t.skip(why);
  const mode = sbin("getenforce").stdout.trim();
  assert.equal(mode, "Enforcing",
    `getenforce says ${mode || "nothing"}. This part proves the proxy works with SELinux on. Run sudo setenforce 1, and check SELINUX=enforcing in /etc/selinux/config.`);
  writeFact("c10.p4.selinux_mode_text", mode);
});

test(`${INSTALLED} is installed, the same as your file, and labelled httpd_config_t`, (t) => {
  if (why) return t.skip(why);
  assert.ok(fs.existsSync(INSTALLED),
    `There is no ${INSTALLED}. Copy your file there: sudo cp challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/lnx-c10.conf /etc/nginx/conf.d/ (README, step 5).`);
  assert.equal(meaning(fs.readFileSync(INSTALLED, "utf8")), meaning(fs.readFileSync(conf, "utf8")),
    `${INSTALLED} is not the same as the file you edited in this folder. Copy it again.`);
  const label = sbin(`stat -c %C ${INSTALLED}`).stdout.trim();
  const type = label.split(":")[2] ?? "";
  assert.equal(type, "httpd_config_t",
    `${INSTALLED} has the label ${label || "(none)"}, type ${type || "(none)"}. nginx may read config files of type httpd_config_t. Run your fix-selinux.sh, which runs restorecon on it.`);
});

test(`the boolean ${BOOLEAN} is on`, (t) => {
  if (why) return t.skip(why);
  const out = sbin(`getsebool ${BOOLEAN}`).stdout.trim();
  assert.match(out, /-->\s*on$/,
    `getsebool ${BOOLEAN} says: ${out || "nothing"}. Run your fixed script with sudo: sudo bash challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/fix-selinux.sh`);
  writeFact("c10.p4.boolean_text", out.split(/\s+/).pop());
});

test("nginx is active and passes a request to daftar-api", async (t) => {
  if (why) return t.skip(why);
  const active = sbin("systemctl is-active nginx").stdout.trim();
  assert.equal(active, "active",
    `systemctl is-active nginx says ${active || "nothing"}. Install and start it: sudo dnf install -y nginx, then sudo systemctl enable --now nginx. Check the config first with sudo nginx -t.`);
  let server = null;
  try {
    try {
      await waitForPort(3000, "127.0.0.1", 300);
    } catch {
      server = start("node daftar-api/server.mjs", { env: { PORT: "3000", HOST: "127.0.0.1" } });
      await waitForPort(3000, "127.0.0.1", 5000);
    }
    const r = sbin(`curl -s --max-time 5 -o /dev/null -w '%{http_code}' -H 'Host: ${HOST_NAME}' http://127.0.0.1/health`);
    const code = r.stdout.trim();
    assert.equal(code, "200",
      code === "502"
        ? "nginx answered 502 Bad Gateway: it may not connect to 127.0.0.1:3000. Read why with sudo ausearch -m AVC -ts recent, then run your fixed fix-selinux.sh."
        : `nginx answered ${code || "nothing"} for Host ${HOST_NAME}. Check that lnx-c10.conf is installed, then sudo nginx -t and sudo systemctl reload nginx.`);
    writeFact("c10.p4.proxy_status_code", Number(code));
  } finally {
    if (server && isLinux) server.kill("SIGTERM");
  }
});
