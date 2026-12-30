import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch, Mock

SKILL = Path(__file__).resolve().parents[1] / "skills/publish"
sys.path[:0] = [str(SKILL / "scripts"), str(SKILL / "references")]
import publish
import reader

HOST = "fixture.invalid.ts.net"
LOCAL = "Host: 127.0.0.1:8762"
REMOTE = f"Host: {HOST}:8762"
OWNER = "Tailscale-User-Login: fixture"


class Publishing(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.source = self.root / "input.html"
        self.data = b"<p>fixture</p>"
        self.source.write_bytes(self.data)
        self.page = self.root / "page.html"
        status = {"BackendState": "Running", "Self": {"DNSName": HOST + "."}}
        cli = patch.object(publish.subprocess, "run")
        cli.start().return_value.stdout = json.dumps(status)
        self.addCleanup(cli.stop)
        http = patch.object(publish.http.client, "HTTPConnection")
        self.http = http.start()
        self.addCleanup(http.stop)
        self.connection = self.http.return_value
        self.connection.getresponse.side_effect = self.response

    def request(self, path, *headers):
        request = Mock()
        wire = "\r\n".join([f"GET {path} HTTP/1.1", *headers, "", ""])
        request.makefile.return_value = io.BytesIO(wire.encode())
        reader.handler(self.root, HOST, "fixture", 8762)(request, ("127.0.0.1", 0), None)
        raw = b"".join(call.args[0] for call in request.sendall.call_args_list)
        head, body = raw.split(b"\r\n\r\n")
        return int(head.split()[1]), head, body

    def response(self):
        method, path = self.connection.request.call_args.args
        self.assertEqual(method, "GET")
        status, _, body = self.request(path, LOCAL)
        return Mock(status=status, read=io.BytesIO(body).read)

    def run_publish(self, slug="page", replace=False):
        return publish.publish(self.source, slug, self.root, replace)

    def test_round_trip(self):
        self.assertEqual(self.run_publish(), f"http://{HOST}:8762/page.html")
        self.http.assert_called_once_with("127.0.0.1", 8762, timeout=5)
        self.assertEqual(self.page.stat().st_mode & 0o777, 0o600)
        self.source.write_bytes(b"<p>updated</p>")
        with self.assertRaisesRegex(ValueError, "exists"):
            self.run_publish()
        self.assertEqual(self.page.read_bytes(), self.data)
        self.run_publish(replace=True)
        self.assertEqual(self.page.read_bytes(), self.source.read_bytes())
        self.assertEqual(set(self.root.iterdir()), {self.source, self.page})

    def test_proxy(self):
        self.run_publish()
        status, head, body = self.request("/page.html", REMOTE, OWNER)
        self.assertEqual((status, body), (200, self.data))
        self.assertIn(b"Content-Security-Policy: sandbox allow-scripts", head)
        self.assertIn(b"default-src 'none'", head)
        for headers in [(REMOTE,), (REMOTE, OWNER, OWNER), (REMOTE, OWNER, REMOTE),
                        (REMOTE, OWNER + "2"), (LOCAL, OWNER), (LOCAL, "Origin: null"),
                        ("Host: invalid", OWNER)]:
            self.assertEqual(self.request("/page.html", *headers)[0], 403)
        for path in ["/", "/feedback", "/../page.html", "/page.html?x"]:
            self.assertEqual(self.request(path, LOCAL)[0], 404)

    def test_bounds(self):
        for slug in ["", "-a", "a-", "a--b", "../a", "A", "é", "a" * 65, "a\n"]:
            with self.assertRaises(ValueError):
                self.run_publish(slug)
        for content in [b"", b"x" * (reader.MAX_BYTES + 1), b"\x00"]:
            self.source.write_bytes(content)
            with self.assertRaises(ValueError):
                self.run_publish()
        self.source.write_bytes(self.data.ljust(reader.MAX_BYTES))
        self.run_publish("a-" + "b" * 62)

    def test_links_and_permissions(self):
        self.page.symlink_to(self.source)
        self.assertEqual(self.request("/page.html", LOCAL)[0], 404)
        for replace in [True, False]:
            with self.assertRaises(ValueError):
                self.run_publish(replace=replace)
        with self.assertRaises(ValueError):
            publish.publish(self.page, "other", self.root)
        self.assertEqual(self.source.read_bytes(), self.data)
        self.root.chmod(0o755)
        with self.assertRaises(ValueError):
            self.run_publish("other")

    def test_failed_readback_preserves_staged_page(self):
        for code in [200, 302, 403]:
            self.connection.getresponse.side_effect = lambda: Mock(
                status=code, read=lambda size: b"different")
            with self.assertRaisesRegex(ValueError, "staged but unverified"):
                self.run_publish(str(code))
            self.assertEqual((self.root / f"{code}.html").read_bytes(), self.data)
