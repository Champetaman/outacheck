import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { countries, markets, pages } from "../lib/routes.ts";

// Each page permits its own scripts and shared error pages. Adding a service
// must not increase the header size or script permissions on any other page.
const hashes = new Map([["default", new Set()]]);
for (const file of readdirSync("out", { recursive: true })) {
  if (!file.endsWith(".html")) continue;
  const html = readFileSync(join("out", file), "utf8");
  const path = file.replaceAll("\\", "/");
  const key = markets.includes(path.split("/")[0]) ? path : "default";
  if (!hashes.has(key)) hashes.set(key, new Set());
  for (const [, attrs, script] of html.matchAll(
    /<script([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    if (/\bsrc=/.test(attrs) || !script) continue;
    const hash =
      "'sha256-" + createHash("sha256").update(script).digest("base64") + "'";
    hashes.get(key).add(hash);
  }
}
const common = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "geolocation=(), camera=(), microphone=(), payment=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};
const headers = {};
let security = "header -Server\nmap {path} {page_policy} {\n";
// Caddy applies the first match before the country rewrite. Put Australian
// pages first, then let every other two-letter alias use the global export.
for (const key of [...hashes.keys()].sort()) {
  const scripts = new Set([...hashes.get(key), ...hashes.get("default")]);
  const policy =
    "default-src 'none'; script-src 'self' " +
    [...scripts].join(" ") +
    "; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'";
  if (!hashes.get(key).size || policy.length > 12000)
    throw Error("Check script hashes for " + key);
  headers[key] = { ...common, "Content-Security-Policy": policy };
  if (key === "default") continue;
  if (!/^(au|global)\/([a-z0-9-]+\/)*index\.html$/.test(key))
    throw Error("Invalid export path " + key);
  const route = key
    .replace(/\/index\.html$/, "")
    .replace(/^global\b/, "(global|[a-z][a-z])");
  security += `  ~^/${route}(/(index[.]html)?)?$ "${policy}"\n`;
}
security += `  default "${headers.default["Content-Security-Policy"]}"\n}\n`;
security +=
  "header {\n" +
  Object.entries(common)
    .map(([k, v]) => k + ' "' + v + '"')
    .join("\n") +
  '\nContent-Security-Policy "{page_policy}"\n}\n';
console.log("Protected " + (hashes.size - 1) + " pages and shared errors");
writeFileSync(".next/headers.json", JSON.stringify(headers));
writeFileSync(".next/security.caddy", security);

// Generate only allowlisted destinations. Neither headers nor arbitrary
// request paths can supply a host, a scheme or an unchecked URL segment.
const catalog = JSON.parse(readFileSync("../shared/catalog.json", "utf8"));
const national = catalog
  .filter((s) => s.market === "australia")
  .map((s) => "services/" + s.slug);
const shared = [
  ...Object.keys(pages),
  ...catalog
    .filter((s) => s.market === "global")
    .map((s) => "services/" + s.slug),
];
if (
  ![...national, ...shared].every((s) => /^(services\/)?[a-z0-9-]+$/.test(s)) ||
  !countries.every((code) => /^[a-z]{2}$/.test(code))
)
  throw Error("Invalid public route");
const aliases = countries.filter((code) => code !== "au").join("|");
writeFileSync(
  ".next/countries.caddy",
  `
map {http.request.header.CF-IPCountry} {visitor} {
${countries.map((code) => "  ~(?i)^" + code + "$ " + code).join("\n")}
  default global
}
map {query} {separator} {
  ~.+ ?
  default ""
}
@entry path_regexp entry ^/(${shared.join("|")})/?$
@national path_regexp national ^/(${national.join("|")})/?$
@alias path_regexp alias ^/(${aliases})(/.*)?$
@home path /au /global
header / Cache-Control "private, no-store"
redir / /{visitor}{separator}{query} 302
header @entry Cache-Control "private, no-store"
redir @entry /{visitor}/{re.entry.1}/{separator}{query} 302
redir @national /au/{re.national.1}/{separator}{query} 308
rewrite @alias /global{re.alias.2}
rewrite @home {path}/index.html
`,
);
