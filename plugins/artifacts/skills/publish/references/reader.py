"""Private standalone HTML reader behind a local Tailscale Serve proxy."""

import argparse
import json
import os
import re
import stat
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

MAX_BYTES = 512 * 1024
ROUTE = re.compile(r"/(?=[a-z0-9-]{1,64}\.html\Z)[a-z0-9]+(?:-[a-z0-9]+)*\.html")
POLICY = (
    "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox; "
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; "
    "img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
)


def read_page(directory, name):
    # Only one basename is accepted. Never follow a link or block on a FIFO.
    if not ROUTE.fullmatch("/" + name):
        return None
    flags = os.O_RDONLY | os.O_NOFOLLOW
    folder = os.open(directory, flags | os.O_DIRECTORY)
    try:
        fd = os.open(name, flags | os.O_NONBLOCK, dir_fd=folder)
    finally:
        os.close(folder)
    with os.fdopen(fd, "rb") as page:
        info = os.fstat(fd)
        if not (
            stat.S_ISREG(info.st_mode)
            and info.st_uid == os.getuid()
            and not info.st_mode & 0o077
            and info.st_nlink == 1
        ):
            return None
        content = page.read(MAX_BYTES + 1)
    return content if 0 < len(content) <= MAX_BYTES else None


def handler(directory, hostname, login, port):
    if not (
        isinstance(login, str)
        and login.strip()
        and isinstance(hostname, str)
        and re.fullmatch(r"[a-z0-9][a-z0-9.-]*\.ts\.net", hostname)
        and 0 < port <= 65535
    ):
        raise ValueError("Expected a private DNS name, owner login and port")

    class Reader(BaseHTTPRequestHandler):
        server_version = "Reader"
        sys_version = ""
        timeout = 10

        def allowed(self):
            hosts = self.headers.get_all("Host", [])
            owners = self.headers.get_all("Tailscale-User-Login", [])
            if hosts == [f"{hostname}:{port}"]:
                return owners == [login]
            return (
                hosts == [f"127.0.0.1:{port}"]
                and not owners
                and not any(
                    h.lower().startswith(("x-forwarded-", "forwarded", "tailscale-"))
                    for h in self.headers
                )
                and not self.headers.get_all("Origin")
                and self.headers.get("Sec-Fetch-Site", "none")
                in ("none", "same-origin")
            )

        def do_GET(self):
            content = None
            if not self.allowed():
                code = 403
            else:
                if ROUTE.fullmatch(self.path):
                    try:
                        content = read_page(directory, self.path[1:])
                    except OSError:
                        pass
                code = 200 if content else 404
            self.send_response(code)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(content or b"")))
            self.send_header("Cache-Control", "private, no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy", POLICY)
            self.end_headers()
            if self.command == "GET" and content:
                self.wfile.write(content)

        do_HEAD = do_GET

        def log_message(self, fmt, *args):
            pass

    return Reader


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("directory", type=Path)
    parser.add_argument(
        "identity", type=Path, help="Private JSON with hostname and login"
    )
    parser.add_argument("--port", type=int, default=8762)
    args = parser.parse_args()
    identity = json.loads(args.identity.read_text(encoding="utf-8"))
    view = handler(args.directory, identity["hostname"], identity["login"], args.port)
    with ThreadingHTTPServer(("127.0.0.1", args.port), view) as server:
        server.serve_forever()


if __name__ == "__main__":
    main()
