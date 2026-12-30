# Private HTML publishing, 2026-12-31

[Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve#identity-headers)
can proxy to loopback and attach the requesting user's identity. A tailnet
can have several users, so the reader checks the exact owner and Host on
proxied requests. Local processes remain trusted.

[miniserve](https://github.com/svenstaro/miniserve) already serves files
and directories. The requested route accepts only a single page basename,
has no index and applies a sandbox to every response. Keep those checks in
the supplied reader. Reuse the existing proxy and publish by atomic file
placement, avoiding another listener or a write API.

[tsatic](https://github.com/bradfitz/tsatic) publishes Google Drive folders
through managed tailnet nodes. A single locally reviewed page on an existing
host needs neither cloud credentials nor new nodes.
