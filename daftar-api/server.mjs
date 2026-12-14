// daftar-api: the small app this course moves onto Linux. Node.js 24, no dependencies.
//
// Settings come from environment variables (module 7):
//   PORT      the port to listen on              (default 3000)
//   HOST      the address to listen on           (default 127.0.0.1, so only this machine can reach it; module 10)
//   DATA_DIR  where notes are written            (default ./sandbox/data)
//   DRAIN_MS  the longest a clean stop may take  (default 2000; challenge 3)
//
// Routes:
//   GET  /health        200 "ok"
//   GET  /              JSON: app, version, hostname, pid, requests served
//   GET  /slow?ms=N     answers after N milliseconds (at most 10000)
//   POST /note          appends the request body as one line to DATA_DIR/notes.log (module 4)
//   GET  /alloc?mb=N    holds N more megabytes of memory, at most 256 in all (module 11)
//
// Each request is logged as one line on standard output:
//   2026-11-15T10:00:00.000Z GET /health 200 1ms
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const VERSION = "1.0.0";
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "127.0.0.1";
const DATA_DIR = path.resolve(process.env.DATA_DIR ?? "sandbox/data");
const DRAIN_MS = Number(process.env.DRAIN_MS ?? 2000);
const held = [];
let served = 0;

function log(req, status, started) {
  process.stdout.write(`${new Date().toISOString()} ${req.method} ${req.url} ${status} ${Date.now() - started}ms\n`);
}

function send(req, res, status, body, started, type = "text/plain") {
  res.writeHead(status, { "content-type": type });
  res.end(body);
  log(req, status, started);
}

export const server = http.createServer((req, res) => {
  const started = Date.now();
  served += 1;
  const url = new URL(req.url, "http://x");
  if (req.method === "GET" && url.pathname === "/health") return send(req, res, 200, "ok\n", started);
  if (req.method === "GET" && url.pathname === "/") {
    const body = JSON.stringify({ app: "daftar-api", version: VERSION, hostname: os.hostname(), pid: process.pid, served }) + "\n";
    return send(req, res, 200, body, started, "application/json");
  }
  if (req.method === "GET" && url.pathname === "/slow") {
    const ms = Math.min(Number(url.searchParams.get("ms") ?? 1000), 10000);
    return setTimeout(() => send(req, res, 200, `slept ${ms}ms\n`, started), ms);
  }
  if (req.method === "POST" && url.pathname === "/note") {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.appendFileSync(path.join(DATA_DIR, "notes.log"), body.replace(/\n/g, " ").trim() + "\n");
        send(req, res, 201, "saved\n", started);
      } catch (err) {
        process.stderr.write(`cannot write note: ${err.code ?? err.message} ${path.join(DATA_DIR, "notes.log")}\n`);
        send(req, res, 500, `cannot write note: ${err.code ?? "error"}\n`, started);
      }
    });
    return;
  }
  if (req.method === "GET" && url.pathname === "/alloc") {
    const mb = Math.max(0, Math.min(Number(url.searchParams.get("mb") ?? 10), 256 - held.length));
    for (let i = 0; i < mb; i += 1) held.push(Buffer.alloc(1024 * 1024, 1));
    return send(req, res, 200, `holding ${held.length} MB\n`, started);
  }
  return send(req, res, 404, "not found\n", started);
});

// Challenge 3, part 2: make the server stop cleanly on SIGTERM.
// Without a handler, SIGTERM ends Node.js at once (your shell shows exit status 143) and cuts off requests that are still running.
// Write a handler here that stops accepting new connections, lets running requests finish,
// and exits with code 0, or with code 1 if they do not finish within DRAIN_MS.

server.listen(PORT, HOST, () => {
  process.stdout.write(`daftar-api ${VERSION} listening on ${HOST}:${PORT} (pid ${process.pid})\n`);
});

server.on("error", (err) => {
  process.stderr.write(`daftar-api: ${err.code === "EADDRINUSE" ? `port ${PORT} is already in use` : err.message}\n`);
  process.exitCode = 1;
});
