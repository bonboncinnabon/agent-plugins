# Optional private reader setup

For an owner setting up a trusted single-user macOS host separately. Skip this for an existing service. The bundled [reader](reader.py) uses Python 3.9+ and the standard library. Keep a stable copy outside the plugin cache and pages directory.

Check the active Tailscale account privately and confirm port 8762 is unused on loopback and in Serve and Funnel. Stop on conflicts. Never expose the backend on a network interface. Any process on this machine can read loopback pages and spoof proxy headers.

For first setup, use a trusted private configuration parent without symlinks. This creates a new service directory and refuses existing files. Keep the identity outside the pages directory and out of version control, logs and chat.

```sh
python3 - <<'PY'
import json, os, subprocess
from pathlib import Path

os.umask(0o077)
status = json.loads(subprocess.check_output(["tailscale", "status", "--json"]))
if status["BackendState"] != "Running":
    raise SystemExit("Connect Tailscale first.")
node = status["Self"]
identity = {
    "hostname": node["DNSName"].removesuffix("."),
    "login": status["User"][str(node["UserID"])]["LoginName"],
}
base = Path.home() / ".config/bonboncinnabon/artifacts"
base.mkdir(mode=0o700, parents=True)
(base / "pages").mkdir(mode=0o700)
with (base / "identity.json").open("x", encoding="utf-8") as file:
    json.dump(identity, file)
PY
```

Keep identity.json at mode 0600 and both directories at 0700. For a custom root, use the same pages directory in the reader and publisher. Refresh the private identity and restart the reader if the account or DNS name changes.

Configure a user LaunchAgent with RunAtLoad and KeepAlive using absolute arguments equivalent to the following command. It binds only to 127.0.0.1.

```sh
python3 "$reader_path" "$base/pages" "$base/identity.json" --port 8762
```

Here `base` is the absolute service directory and `reader_path` is the stable reader copy. After checking the backend, the owner can configure the private background route with `tailscale serve --bg --http=8762 http://127.0.0.1:8762`. Never use Funnel. Verify Serve status and restrict tailnet access to the owner.

Expect `http://<full-self-dns-name>:8762/<slug>.html` to work only with the exact Host including port and a single matching Tailscale-User-Login from Serve. Test with a harmless page from the owner's phone and verify other users receive 403 or cannot connect. Plain local readback uses `http://127.0.0.1:8762/<slug>.html` without proxy headers. The root returns 404. There is no listing or feedback API.
