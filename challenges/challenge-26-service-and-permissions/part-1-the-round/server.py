#!/usr/bin/env python3
# reports: writes a small report at start and on POST /run, and answers /health.
import os, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8090"))
HOST = os.environ.get("HOST", "127.0.0.1")
OUT = os.environ.get("OUT_DIR", "/srv/reports/out")
count = 0

def write_report():
    global count
    count += 1
    name = os.path.join(OUT, time.strftime("report-%Y%m%d-%H%M%S") + f"-{os.getpid()}-{count}.txt")
    with open(name, "w", encoding="utf-8") as f:
        f.write("orders: 42\nreturns: 1\n")
    print(f"wrote {name}", flush=True)
    return name

class Handler(BaseHTTPRequestHandler):
    def reply(self, code, text):
        body = (text + "\n").encode()
        self.send_response(code)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            return self.reply(200, "ok")
        self.reply(404, "not found")

    def do_POST(self):
        if self.path != "/run":
            return self.reply(404, "not found")
        self.reply(201, write_report())

    def log_message(self, fmt, *args):
        print(f"{self.command} {self.path} {args[1] if len(args) > 1 else ''}", flush=True)

if __name__ == "__main__":
    write_report()
    print(f"reports listening on {HOST}:{PORT}, writing to {OUT}", flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
