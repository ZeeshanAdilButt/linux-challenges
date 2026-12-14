// lnx-c7-holder: a program that writes a big log and keeps it open, like a server whose log
// someone deleted to free space. Challenge 7, part 2. start-holder.sh starts it.
// Usage: node lnx-c7-holder.mjs FILE MB
import fs from "node:fs";

const file = process.argv[2];
const mb = Math.min(Number(process.argv[3] ?? 100), 200);
if (!file || !(mb > 0)) {
  process.stderr.write("usage: node lnx-c7-holder.mjs FILE MB (MB from 1 to 200)\n");
  process.exit(2);
}
const fd = fs.openSync(file, "w");
const chunk = Buffer.alloc(1024 * 1024, "x");
for (let i = 0; i < mb; i += 1) fs.writeSync(fd, chunk);
fs.fsyncSync(fd);
process.stdout.write(`lnx-c7-holder ${process.pid} holds ${file} open, ${mb} MB\n`);

// Keep the file open and do nothing, like a server between requests.
setInterval(() => {}, 60 * 1000);
// A safety net: a holder you forget about ends by itself after one hour, and the space comes back.
setTimeout(() => process.exit(0), 60 * 60 * 1000).unref();
