"""Fixed HTTPS destinations. Run one request in a time-limited child process."""

import socket
import ssl
import sys
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from http.client import HTTPSConnection
from ipaddress import IPv6Address, ip_address

from .config import SOURCES

LIMIT = 512 * 1024


def destinations(host: str) -> list[str]:
    addresses = [str(row[4][0]) for row in socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)]
    for address in addresses:
        ip = ip_address(address)
        if (
            not ip.is_global
            or ip.is_multicast
            or ip.is_reserved
            or (isinstance(ip, IPv6Address) and (ip.ipv4_mapped or ip.sixtofour or ip.teredo))
        ):
            raise ValueError("Blocked destination")
    if not addresses:
        raise ValueError("No address")
    return addresses


class PinnedConnection(HTTPSConnection):
    def connect(self) -> None:
        addresses = destinations(self.host)
        context = ssl.create_default_context()
        last: OSError | None = None
        for address in addresses[:3]:
            try:
                raw = socket.create_connection((address, 443), timeout=4)
            except OSError as exc:
                last = exc
                continue
            self.sock = context.wrap_socket(raw, server_hostname=self.host)
            return
        raise OSError("Cannot connect") from last


def fetch(slug: str, kind: str) -> bytes:
    source = SOURCES[slug]
    host = source.host
    if kind == "summary":
        path = source.path
    elif kind == "history" and not source.current_only:
        path = "/api/v2/incidents.json"
    else:
        raise ValueError("Unsupported feed")
    conn = PinnedConnection(host, 443, timeout=4)
    try:
        conn.request(
            "GET",
            path,
            headers={
                "Accept": "application/json",
                "Accept-Encoding": "identity",
                "User-Agent": "outacheck/1.0 (status monitor)",
            },
        )
        response = conn.getresponse()
        if (
            response.status != 200
            or response.headers.get_content_type() != "application/json"
            or response.headers.get("Content-Encoding", "identity") != "identity"
            or not 0 <= int(response.headers.get("Content-Length", "0")) <= LIMIT
        ):
            raise ValueError("Unexpected response")
        sent = parsedate_to_datetime(response.headers["Date"])
        if (
            not -30 <= (datetime.now(UTC) - sent).total_seconds() <= 120
            or not 0 <= int(response.headers.get("Age", "0")) <= 120
        ):
            raise ValueError("Stale response")
        content = response.read(LIMIT + 1)
        if len(content) > LIMIT:
            raise ValueError("Response too large")
        return content
    finally:
        conn.close()


if __name__ == "__main__":
    try:
        sys.stdout.buffer.write(fetch(sys.argv[1], sys.argv[2]))
    except Exception:
        sys.exit(1)
