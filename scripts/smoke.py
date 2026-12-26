"""Read-only deployment checks. Always connect to local Caddy."""

import base64
import hashlib
import json
import re
import time
from http.client import HTTPConnection
from pathlib import Path


def check_scripts(path: str, policy: str, body: bytes) -> None:
    if not policy or len(policy) > 12000 or "unsafe-" in policy:
        raise RuntimeError(f"Unexpected script policy for {path}")
    scripts = re.findall(rb"<script([^>]*)>(.*?)</script>", body, re.I | re.S)
    inline = [script for attrs, script in scripts if b"src=" not in attrs and script]
    if not inline:
        raise RuntimeError(f"No inline scripts found on {path}")
    for script in inline:
        digest = base64.b64encode(hashlib.sha256(script).digest()).decode("ascii")
        if f"'sha256-{digest}'" not in policy:
            raise RuntimeError(f"Missing script hash for {path}")


def check_routing() -> None:
    connection = HTTPConnection("127.0.0.1", 8080, timeout=10)
    for code, prefix in (
        ("AU", "/au"),
        ("CO", "/co"),
        ("NZ", "/nz"),
        ("GB", "/gb"),
        ("jp", "/jp"),
        ("ZA", "/za"),
        ("XX", "/global"),
        ("T1", "/global"),
        ("ZZ", "/global"),
        ("", "/global"),
    ):
        headers = {"CF-IPCountry": code} if code else {}
        for path, target in (
            ("/", prefix),
            ("/?a=1&b=2", prefix + "?a=1&b=2"),
            ("/services/canva/", prefix + "/services/canva/"),
        ):
            connection.request("GET", path, headers=headers)
            response = connection.getresponse()
            response.read()
            if response.status != 302 or response.headers.get("Location") != target:
                raise RuntimeError(f"Incorrect redirect for {code} on {path}")
            if "no-store" not in response.headers.get("Cache-Control", ""):
                raise RuntimeError("Cacheable country redirect")
    for path, expected in (
        ("/co", 200),
        ("/nz/services/canva/", 200),
        ("/gb/privacy/", 200),
        ("/co/services/ubank/", 404),
        ("/zz", 404),
        ("/services/ubank/", 308),
    ):
        connection.request("GET", path, headers={"CF-IPCountry": "AU"})
        response = connection.getresponse()
        body = response.read()
        if response.status != expected:
            raise RuntimeError(f"{path}: {response.status}")
        if expected in (200, 404):
            check_scripts(path, response.headers.get("Content-Security-Policy", ""), body)
    for path in ("/", "/au", "/co", "/about/", "/api/health"):
        connection.request("POST", path)
        response = connection.getresponse()
        response.read()
        if response.status != 405:
            raise RuntimeError(f"Unexpected method handling on {path}")
    connection.close()
    print("Country routing passed")


def check() -> None:
    check_routing()
    path = Path(__file__).resolve().parents[1] / "shared" / "catalog.json"
    catalogue = json.loads(path.read_bytes())
    routes = [f"/au/services/{s['slug']}/" for s in catalogue]
    routes.extend(f"/global/services/{s['slug']}/" for s in catalogue if s["market"] == "global")
    for path in (
        "/au",
        "/global",
        "/au/services/",
        "/au/methodology/",
        "/global/services/",
        "/global/methodology/",
        *routes,
        "/robots.txt",
        "/sitemap.xml",
        "/api/health",
        "/api/v1/status",
    ):
        connection = HTTPConnection("127.0.0.1", 8080, timeout=10)
        connection.request("GET", path)
        res = connection.getresponse()
        body = res.read()
        if res.status != 200:
            raise RuntimeError(f"{path}: {res.status}")
        if res.headers.get_content_type() == "text/html":
            check_scripts(path, res.headers.get("Content-Security-Policy", ""), body)
            if not res.headers.get("Strict-Transport-Security") or b"Example in NSW" in body:
                raise RuntimeError("Invalid deployment")
        if path == "/sitemap.xml" and any(route.encode() not in body for route in routes):
            raise RuntimeError("Missing provider in sitemap")
        if path == "/api/v1/status":
            reports = json.loads(body)["reports"]
            if [(r["slug"], r["market"]) for r in reports] != [
                (s["slug"], s["market"]) for s in catalogue
            ] or "no-store" not in res.headers["Cache-Control"]:
                raise RuntimeError("Status endpoint failed")
        connection.close()
        print(path, res.status)


if __name__ == "__main__":
    for attempt in range(6):
        try:
            check()
            break
        except OSError:
            if attempt == 5:
                raise
            time.sleep(2)
