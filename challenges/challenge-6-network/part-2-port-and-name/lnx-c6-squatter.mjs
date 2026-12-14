// lnx-c6-squatter: another program on this machine that already uses port 3006, like a teammate's
// reports service. Challenge 6, part 2. start-squatter.sh starts it; you find it by its port.
// It is not yours to stop: move daftar-api to a free port instead.
// Usage: node lnx-c6-squatter.mjs PORT
import http from "node:http";

const port = Number(process.argv[2] ?? 3006);
const server = http.createServer((req, res) => res.end("reports service, not daftar-api\n"));
server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`lnx-c6-squatter listening on 127.0.0.1:${port}\n`);
});
server.on("error", (err) => {
  process.stderr.write(`lnx-c6-squatter: ${err.code === "EADDRINUSE" ? `port ${port} is already in use` : err.message}\n`);
  process.exitCode = 1;
});

// A safety net: it ends by itself after one hour.
setTimeout(() => process.exit(0), 60 * 60 * 1000).unref();
