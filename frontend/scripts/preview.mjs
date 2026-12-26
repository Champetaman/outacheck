// Test-only static preview. Bind loopback and serve only files inventoried at startup.
import { countryCode, countries, publicPaths } from "../lib/routes.ts";
import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
const files = new Set(
  readdirSync("out", { recursive: true }).map((f) => f.replaceAll("\\", "/")),
);
const headers = JSON.parse(readFileSync(".next/headers.json", "utf8"));
const catalog = JSON.parse(readFileSync("../shared/catalog.json", "utf8"));
const pages = new Set(publicPaths(catalog));
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".tsv": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};
createServer(async (req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405);
    res.end();
    return;
  }
  const url = req.url.split("?")[0];
  if (url === "/api/v1/status") {
    try {
      const r = await fetch("http://127.0.0.1:8173/api/v1/status", {
        signal: AbortSignal.timeout(5000),
      });
      res.writeHead(r.status, { "Content-Type": "application/json" });
      res.end(await r.text());
    } catch {
      res.writeHead(503);
      res.end();
    }
    return;
  }
  // Mirror the production entry redirects and country aliases on loopback.
  const country = url.split("/")[1];
  const market = country === "au" ? "au" : "global";
  const query = req.url.slice(url.length);
  const canonical = url.endsWith("/") ? url : url + "/";
  if (pages.has("/au" + canonical) || url === "/") {
    const shared = url === "/" || pages.has("/global" + canonical);
    const code = shared ? countryCode(req.headers["cf-ipcountry"]) : "au";
    res.writeHead(shared ? 302 : 308, {
      Location: "/" + code + (url === "/" ? "" : canonical) + query,
      "Cache-Control": "private, no-store",
    });
    res.end();
    return;
  }
  const target =
    countries.includes(country) || country === "global"
      ? "/" + market + (url.slice(country.length + 1) || "/")
      : url;
  const path = target.slice(1) + (target.endsWith("/") ? "index.html" : "");
  const mime = types[extname(path)];
  if (!files.has(path) || !mime) {
    res.writeHead(404, { ...headers.default, "Content-Type": types[".html"] });
    res.end(readFileSync("out/404.html"));
    return;
  }
  res.writeHead(200, {
    ...(headers[path] ?? headers.default),
    "Content-Type": mime,
  });
  res.end(readFileSync(join("out", path)));
}).listen(4173, "127.0.0.1");
