// Audit the release build served by local Caddy, including the read-only API.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { URL } from "node:url";
import { chromium } from "@playwright/test";
import { launch } from "chrome-launcher";
import lighthouse, { desktopConfig } from "lighthouse";
import { publicPaths } from "../lib/routes.ts";

const origin = new URL("http://127.0.0.1");
origin.port = process.env.HTTP_PORT || "8080";
const catalog = JSON.parse(readFileSync("../shared/catalog.json", "utf8"));
const routes = publicPaths(catalog);
const sitemap = await fetch(new URL("/sitemap.xml", origin), {
  redirect: "error",
});
const published = new Set(
  [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, url]) => new URL(url).pathname,
  ),
);
if (
  !sitemap.ok ||
  routes.length !== published.size ||
  routes.some((path) => !published.has(path))
)
  throw Error(
    "The served sitemap does not match the public routes. Rebuild the web image.",
  );
const selected = process.argv.slice(2);
if (selected.some((route) => !routes.includes(route)))
  throw Error("Use the exact paths from the sitemap.");
const target = selected.length ? selected : routes;
const directory = selected.length
  ? "test-results/lighthouse/targeted"
  : "test-results/lighthouse";
mkdirSync(directory, { recursive: true });
async function startChrome() {
  // The test container has a private loopback interface. Use its bundled
  // Playwright browser without publishing the debugging port to the host.
  if (process.env.LIGHTHOUSE_CONTAINER === "1") {
    const port = 9222;
    const browser = await chromium.launch({
      args: [`--remote-debugging-port=${port}`],
    });
    return { port, kill: () => browser.close() };
  }
  return launch({
    chromePath: process.env.CHROME_PATH || chromium.executablePath(),
    chromeFlags: ["--headless"],
  });
}
const chrome = await startChrome();
const scores = [];
const categories = [
  "performance",
  "accessibility",
  "best-practices",
  "seo",
  "agentic-browsing",
];
console.log("Profile, path,", categories.join(", "));
try {
  for (const path of target) {
    for (const profile of ["mobile", "desktop"]) {
      const url = new URL(path, origin).href;
      const { lhr } = await lighthouse(
        url,
        { port: chrome.port, logLevel: "error" },
        profile === "desktop" ? desktopConfig : undefined,
      );
      const name = path.slice(1).replace(/\/$/, "").replaceAll("/", "-");
      writeFileSync(
        `${directory}/${name}-${profile}.json`,
        JSON.stringify(lhr),
      );
      if (lhr.runtimeError || lhr.finalDisplayedUrl !== url) {
        console.error(url, lhr.runtimeError?.message || "Unexpected redirect");
        process.exitCode = 1;
      }
      const row = { path, profile, report: name + "-" + profile + ".json" };
      for (const id of categories) {
        const score = lhr.categories[id]?.score;
        row[id] = score == null ? null : Math.round(score * 100);
        if (score !== 1) process.exitCode = 1;
      }
      scores.push(row);
      console.log(profile, path, ...categories.map((key) => row[key]));
      if (row.performance !== 100) {
        console.log(
          ...[
            "first-contentful-paint",
            "largest-contentful-paint",
            "speed-index",
            "total-blocking-time",
            "cumulative-layout-shift",
          ].map(
            (id) => `${id} ${lhr.audits[id]?.displayValue ?? "unavailable"}`,
          ),
        );
      }
      writeFileSync(
        directory + "/scores.json",
        JSON.stringify(scores, null, 2),
      );
    }
  }
} finally {
  await chrome.kill();
}
const passed = scores.filter((row) =>
  categories.every((id) => row[id] === 100),
);
console.log(
  `${passed.length}/${scores.length} perfect scores. See ${directory}/scores.json`,
);
