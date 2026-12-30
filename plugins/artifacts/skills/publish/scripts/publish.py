"""Stage one reviewed page and verify the existing reader's response."""

import argparse
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import secrets
import stat
import subprocess
import sys

LIMIT = 512 * 1024
PORT = 8762
DEFAULT_ROOT = Path.home() / ".config/bonboncinnabon/artifacts/pages"


def hostname():
    result = subprocess.run(
        ["tailscale", "status", "--json"], capture_output=True, check=True, timeout=10
    )
    status = json.loads(result.stdout)
    name = status["Self"]["DNSName"].removesuffix(".")
    if status["BackendState"] != "Running" or not re.fullmatch(
        r"(?:[a-z0-9][a-z0-9-]*\.){2,}ts\.net", name
    ):
        raise ValueError("Check the active Tailscale account and full DNS name.")
    return name


def check_path(path):
    if not path.is_absolute() or path.resolve(strict=True) != path:
        raise ValueError("Use an existing absolute path without symlinks or '..'.")


def read_source(source):
    check_path(source)
    if source.suffix != ".html":
        raise ValueError("Select a standalone .html file.")
    fd = os.open(source, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as page:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
            raise ValueError("Select a regular file without links.")
        data = page.read(LIMIT + 1)
    if not data or len(data) > LIMIT or b"\0" in data or not data.decode().strip():
        raise ValueError("Use nonempty UTF-8 HTML up to 512 KiB.")
    return data


def stage(root, name, data, replace):
    check_path(root)
    folder = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        info = os.fstat(folder)
        if info.st_uid != os.getuid() or info.st_mode & 0o077:
            raise ValueError("Use a private pages directory owned by the current user.")
        if replace:
            old = os.stat(name, dir_fd=folder, follow_symlinks=False)
            if (not stat.S_ISREG(old.st_mode) or old.st_uid != os.getuid()
                    or old.st_nlink != 1 or old.st_mode & 0o077):
                raise ValueError("Replacement requires a private, unlinked regular page.")
        temp = "." + secrets.token_hex(16)
        fd = os.open(temp, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600, dir_fd=folder)
        try:
            with os.fdopen(fd, "wb") as page:
                page.write(data)
                page.flush()
                os.fsync(fd)
            if replace:
                os.replace(temp, name, src_dir_fd=folder, dst_dir_fd=folder)
                temp = None
            else:
                # link fails atomically if another publisher claimed this slug.
                os.link(temp, name, src_dir_fd=folder, dst_dir_fd=folder)
        finally:
            if temp:
                os.unlink(temp, dir_fd=folder)
    finally:
        os.close(folder)


def verify(name, data):
    connection = http.client.HTTPConnection("127.0.0.1", PORT, timeout=5)
    try:
        connection.request("GET", "/" + name)
        response = connection.getresponse()
        if response.status != 200:
            raise ValueError(f"Reader returned HTTP {response.status}.")
        if hashlib.sha256(response.read(LIMIT + 1)).digest() != hashlib.sha256(data).digest():
            raise ValueError("Reader returned different bytes.")
    finally:
        connection.close()


def publish(source, slug, root, replace=False):
    if len(slug) > 64 or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
        raise ValueError("Use up to 64 lowercase ASCII letters or digits separated by single hyphens.")
    name = slug + ".html"
    data = read_source(source)
    host = hostname()
    try:
        stage(root, name, data, replace)
    except FileExistsError:
        raise ValueError("Page exists. Choose another slug or request replacement approval.") from None
    try:
        verify(name, data)
    except (http.client.HTTPException, OSError, ValueError) as error:
        raise ValueError(f"Page staged but unverified. Check the reader before retrying. {error}") from error
    return f"http://{host}:{PORT}/{name}"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("source", type=Path)
    parser.add_argument("slug")
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT, help="Absolute pages directory")
    parser.add_argument("--replace", action="store_true", help="Replace an explicitly approved existing page")
    args = parser.parse_args()
    try:
        print(publish(**vars(args)))
    except (OSError, ValueError, subprocess.SubprocessError, KeyError, TypeError, AttributeError, RuntimeError) as error:
        sys.exit(f"Publish failed. {error}")
