import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { merge, catalog, regions } from "../lib/data";
import { pages } from "../lib/routes";
async function respond(page: Page) {
  const now = Date.now();
  await page.route("**/api/v1/status", (route) =>
    route.fulfill({
      json: {
        generated: new Date(now).toISOString(),
        reports: merge(null, now).map((s, i) => ({
          ...s,
          status:
            i === 0
              ? "Degraded Performance"
              : s.slug === "canva"
                ? "Service Outage"
                : "Operational",
          observed: new Date(now).toISOString(),
          expires: new Date(now + 120000).toISOString(),
          components:
            s.slug === "telair"
              ? [
                  { name: "NSW Data · NSW - NBN", status: "Operational" },
                  { name: "VIC Data · VIC - NBN", status: "Operational" },
                ]
              : s.slug === "lightning-ip"
                ? [
                    {
                      name: "Business Systems · Cloudflare DNS",
                      status: "Operational",
                    },
                  ]
                : [
                    {
                      name: "Test component",
                      status: i === 0 ? "Degraded Performance" : "Operational",
                    },
                  ],
          events:
            i === 0 || s.slug === "canva"
              ? [
                  {
                    key: "event",
                    title: i === 0 ? "Example in NSW" : "Global example in WA",
                    locations: [i === 0 ? "NSW" : "WA"],
                    kind: "incident",
                    stage: "Investigating",
                    started: new Date(now).toISOString(),
                    published: new Date(now).toISOString(),
                    observed: new Date(now).toISOString(),
                    timeline: [],
                    components: ["Test component"],
                    alternatives: [],
                  },
                ]
              : [],
        })),
      },
    }),
  );
}
async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => [
      v.id,
      ...v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    ]),
  ).toEqual([]);
}
test.describe("small screens", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 780 } });
  test("the comparison table scrolls without moving the page", async ({
    page,
  }) => {
    await respond(page);
    await page.goto("/au/reliability/");
    const table = page.getByRole("region", { name: "Provider comparisons" });
    await table.press("ArrowRight");
    await expect
      .poll(() => table.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
    await page.getByRole("button", { name: "Use dark mode" }).tap();
    await expect(
      page.getByRole("button", { name: "Use light mode" }),
    ).toBeVisible();
    await audit(page);
  });
  test("menu focus, touch targets and locality suggestions", async ({
    page,
  }) => {
    await respond(page);
    await page.goto("/au");
    const menu = page.getByRole("button", { name: "Main menu" });
    await menu.press("Enter");
    const main = page.getByRole("navigation", { name: "Main" });
    await expect(main.getByRole("link").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await expect(main).toBeHidden();
    await menu.tap();
    await main.getByRole("link", { name: "All services" }).tap();
    await expect(page).toHaveURL(/\/services\/$/);
    await expect(main).toBeHidden();
    const search = page.getByRole("searchbox");
    await search.tap();
    await search.fill("3000");
    const option = page.getByRole("button", {
      name: "Melbourne VIC 3000",
      exact: true,
    });
    await expect(option).toBeVisible();
    const box = await option.boundingBox();
    expect(box?.width).toBeGreaterThan(200);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await option.tap();
    await expect(page.locator(".applied")).toContainText("Melbourne");
  });
});

test("a failed manual refresh cannot extend the last successful check", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/v1/status", (route) => {
    if (++calls > 1) return route.abort();
    const now = Date.now();
    return route.fulfill({
      json: {
        generated: new Date(now).toISOString(),
        reports: merge(null, now).map((s) => ({
          ...s,
          status: "Operational",
          observed: new Date(now).toISOString(),
          expires: new Date(now + 3000).toISOString(),
          components: [{ name: "Test component", status: "Operational" }],
        })),
      },
    });
  });
  await page.goto("/au/services/ubank/");
  const badges = page.locator(".detail .badge");
  await expect(badges).toHaveText(["Operational", "Operational"]);
  await page.getByRole("button", { name: "Refresh status" }).click();
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toContainText("Refresh failed");
  await expect(badges).toHaveText(["Unknown", "Unknown"], { timeout: 8000 });
  await expect(alert).toContainText("Last check has expired");
  await audit(page);
});

async function holdStatusResponse(page: Page, path: string) {
  const ready = Promise.withResolvers<void>();
  await page.route("**/api/v1/status", async (route) => {
    await ready.promise;
    await route.fulfill({
      json: {
        generated: new Date().toISOString(),
        reports: merge(null, 0).map((s) => ({
          ...s,
          evidence: "Live checks are not enabled",
        })),
      },
    });
  });
  await page.goto(path);
  await expect(page.getByText("Checking sources…")).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return ready.resolve;
}

test("the loading and disabled notices keep the overview in place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 850 });
  const release = await holdStatusResponse(page, "/au");
  const summary = page.locator(".summary");
  const before = await summary.boundingBox();
  release();
  await expect(page.locator(".warning")).toContainText("Live checks are off");
  expect((await summary.boundingBox())?.y).toBe(before?.y);
});

test("short service names keep the refresh button on its own row while loading", async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 823 });
  const release = await holdStatusResponse(page, "/au/services/azupay/");
  const refresh = page.getByRole("button", { name: "Refresh status" });
  const before = await refresh.boundingBox();
  release();
  await expect(refresh).toBeEnabled();
  expect(await refresh.boundingBox()).toEqual(before);
});

test("the missing page offers a keyboard-accessible return to service status", async ({
  page,
}) => {
  await page.goto("/404.html");
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await audit(page);
  await page.getByRole("link", { name: "Check service status" }).press("Enter");
  await expect(page).toHaveURL(/\/global$/);
  await expect(page.getByRole("searchbox")).toBeVisible();
});
for (const width of [1440, 390, 320]) {
  test(
    "keyboard, search, map, dark theme and accessibility at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 950 });
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (/Content Security Policy/i.test(msg.text()))
          errors.push(msg.text().slice(0, 140));
      });
      await respond(page);
      await page.goto("/au");
      await expect(page.getByText("Example in NSW")).toBeVisible();
      await page.screenshot({
        path: "test-results/home-" + width + ".png",
        fullPage: true,
      });
      await page.locator("footer").screenshot({
        path: "test-results/footer-" + width + ".png",
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await audit(page);
      await page.keyboard.press("/");
      const field = page.getByRole("searchbox");
      await expect(field).toBeFocused();
      await field.fill("3000");
      await page
        .getByRole("button", { name: "Melbourne VIC 3000", exact: true })
        .click();
      await expect(page.getByText("Example in NSW")).toHaveCount(0);
      await page
        .getByRole("button", { name: /New South Wales/ })
        .press("Enter");
      await expect(page.getByText("Example in NSW")).toBeVisible();
      await page.getByRole("button", { name: "Use dark mode" }).click();
      await page.screenshot({
        path: "test-results/dark-" + width + ".png",
        fullPage: true,
      });
      await page.locator("footer").screenshot({
        path: "test-results/footer-dark-" + width + ".png",
      });
      await audit(page);
      await page.getByRole("link", { name: /ubank.*Degraded/ }).click();
      await expect(page).toHaveURL(/\/services\/ubank\/$/);
      await expect(
        page.getByRole("heading", { name: "ubank", exact: true }),
      ).toBeVisible({ timeout: 15000 });
      await expect(
        page.getByText("Test component", { exact: true }),
      ).toBeVisible();
      await audit(page);
      await page.locator("details summary").first().click();
      await expect(
        page.getByText("Verified alternatives", { exact: false }).first(),
      ).toBeVisible();
      expect(errors).toEqual([]);
    },
  );
}
test("unavailable API keeps unknown states and in-app source details", async ({
  page,
}) => {
  await page.route("**/api/v1/status", (route) => route.abort());
  await page.goto("/au/services/ubank/");
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Refresh failed. No verified observation available" }),
  ).toBeVisible();
  await expect(page.getByText("Unknown", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Source and coverage" }),
  ).toHaveAttribute("href", "/au/methodology/#ubank");
});

test("directory shows only internal service results and filters by region and category", async ({
  page,
}) => {
  await respond(page);
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto("/au/services/");
  const directory = page.locator(".directory");
  await expect(directory.locator("a.provider")).toHaveCount(catalog.length);
  await expect(
    directory.locator('a.provider[href^="/au/services/"] .badge'),
  ).toHaveCount(catalog.length);
  await expect(directory.locator(".scope")).toHaveCount(
    catalog.filter((s) => s.market === "global").length,
  );
  await expect(page.locator(".counts .state2 strong")).toHaveText("1");
  await expect(page.locator(".counts .state2 small")).toContainText(
    "0 AU 1 global",
  );
  await expect(page.locator(".counts .state0 strong")).toHaveText(
    String(catalog.length - 2),
  );
  const search = page.getByRole("searchbox");
  await search.fill("Telstra");
  await expect(page.locator(".suggest a")).toHaveCount(0);
  await search.press("Enter");
  await expect(directory.locator("a.provider")).toHaveCount(0);
  await directory.getByRole("button", { name: "Clear filters" }).click();
  await page
    .getByLabel("Service category")
    .selectOption("Banking and Payments");
  await page.getByLabel("Filter by state or territory").selectOption("TAS");
  await expect(directory.locator("a.provider")).toHaveCount(0);
  await expect(directory.locator(".empty")).toContainText("TAS");
  await page.getByLabel("Filter by state or territory").selectOption("NSW");
  await expect(directory.locator("a.provider")).toHaveCount(1);
  await expect(directory.locator("a.provider")).toContainText("ubank");
  await expect(directory.locator(".scope")).toHaveCount(0);
  await audit(page);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await search.fill("Canva");
  await page.locator(".suggest a").first().click();
  await expect(page).toHaveURL(/services\/canva\//);
  await expect(page.getByText(/Global design platform/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Source and coverage" }),
  ).toHaveAttribute("href", "/au/methodology/#canva");
  await expect(page.getByText("Service Outage", { exact: true })).toBeVisible();
});

test("Wise stays discoverable through Unknown, with an explanation and open reports", async ({
  page,
}) => {
  const now = Date.now();
  const observed = new Date(now).toISOString();
  await page.route("**/api/v1/status", (route) =>
    route.fulfill({
      json: {
        generated: observed,
        reports: merge(null, now).map((s) => ({
          ...s,
          observed,
          expires: new Date(now + 120000).toISOString(),
          status: "Operational",
          components: [{ name: "Example", status: "Operational" }],
          ...(s.slug === "wise" && {
            status: "Unknown",
            evidence:
              "All reported components are operational, but the provider still has 2 open incidents",
            events: ["Monitoring", "Identified"].map((stage, i) => ({
              key: "example" + i,
              title: "Transfer example " + i,
              kind: "incident",
              stage,
              started: observed,
              published: observed,
              observed,
              timeline: [],
              locations: [],
              components: ["Example"],
              alternatives: [],
            })),
          }),
        })),
      },
    }),
  );
  await page.goto("/au");
  const unknown = page.locator(".summary .state4");
  await expect(unknown.locator("strong")).toHaveText("1");
  await expect(unknown.locator("small")).toContainText("0 AU 1 global");
  await page.getByLabel("Feed coverage").selectOption("australia");
  await expect(unknown.locator("strong")).toHaveText("0");
  await page.getByLabel("Feed coverage").selectOption("global");
  await unknown.click();
  await expect(page.locator(".directory a.provider")).toHaveCount(1);
  await page.getByLabel("Feed coverage").selectOption("");
  await unknown.click();
  await expect(page.locator(".directory a.provider")).toHaveCount(1);
  await page.locator(".directory a.provider").click();
  await expect(page).toHaveURL(/wise\/$/);
  await expect(page.locator(".detail .heading .badge")).toHaveText("Unknown");
  await expect(page.locator(".parts .badge")).toHaveText("Operational");
  await expect(page.getByText(/2 open incidents/)).toBeVisible();
  await page.getByRole("link", { name: "View open incidents" }).click();
  await expect(page.locator("#incidents details")).toHaveCount(2);
  await page.screenshot({ path: "test-results/wise.png", fullPage: true });
  await audit(page);
});

test("every state has separate internet and property reports, with no global or interstate spillover", async ({
  page,
}) => {
  const now = Date.now();
  const observed = new Date(now).toISOString();
  await page.route("**/api/v1/status", (route) =>
    route.fulfill({
      json: {
        generated: observed,
        reports: merge(null, now).map((s) => ({
          ...s,
          observed,
          expires: new Date(now + 120000).toISOString(),
          status: s.slug === "pexa" ? "Service Outage" : "Operational",
          components: regions.map((r) => ({
            name:
              s.slug === "myowntel"
                ? r + " - Internet Services · " + r + " - NBN"
                : s.slug === "telair"
                  ? r + " Data · " + r + " - Fibre"
                  : s.slug === "pexa"
                    ? "Stamp Duty Services · " + r
                    : "Example " + r,
            status:
              s.slug === "pexa" && r === "TAS"
                ? "Service Outage"
                : "Operational",
          })),
        })),
      },
    }),
  );
  await page.goto("/au/services/");
  await expect(page.locator(".counts .state2 strong")).toHaveText("1");
  for (const r of regions) {
    const state = page.getByRole("button", {
      name: new RegExp("^" + r + " [0-9]+ reports"),
    });
    await state.press("Enter");
    await expect(state).toHaveAttribute("aria-pressed", "true");
    const list = page.locator(".directory");
    await expect(list).toContainText("MyOwnTel");
    await expect(list).toContainText("Telair");
    await expect(list).toContainText("PEXA");
    await expect(list.locator(".scope")).toHaveCount(0);
    await expect(list.locator('a[href*="/pexa/"] > .badge')).toHaveText(
      r === "TAS" ? "Service Outage" : "Operational",
    );
    await expect(page.locator(".counts .state2 strong")).toHaveText(
      r === "TAS" ? "1" : "0",
    );
    await expect(list.locator('a[href*="/data-wa/"]')).toHaveCount(
      r === "WA" ? 1 : 0,
    );
    await expect(list.locator('a[href*="/nsw-lrs/"]')).toHaveCount(
      r === "NSW" ? 1 : 0,
    );
  }
  await page.screenshot({ path: "test-results/state.png", fullPage: true });
  await page.setViewportSize({ width: 320, height: 820 });
  await page.getByRole("button", { name: "Use dark mode" }).click();
  await page.screenshot({
    path: "test-results/state-dark.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await audit(page);
});

test("Accounting, council software and game searches lead to the right products", async ({
  page,
}) => {
  await respond(page);
  await page.goto("/au/services/");
  await page.getByLabel("Service category").selectOption("Accounting");
  await expect(page.locator(".directory a.provider strong")).toHaveText([
    "Class",
    "Xero",
  ]);
  await page.getByLabel("Service category").selectOption("");
  const search = page.getByRole("searchbox");
  await search.fill("OpenCities");
  await expect(page.locator(".directory a.provider")).toContainText(
    "Via Granicus",
  );
  await search.fill("Fortnite");
  await page.locator(".suggest a").first().click();
  await expect(page).toHaveURL(/epic-games\/#fortnite$/);
  await expect(page.locator("#fortnite h2")).toContainText("Fortnite");
});

test("home preview steps through providers and excludes global incidents from the map", async ({
  page,
}) => {
  await respond(page);
  await page.goto("/au");
  await expect(page.getByText("Global example in WA")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /WA 0 reports/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next services" }).click();
  await expect(page.locator(".pager span")).toHaveText(/^7–12 of /);
  await page
    .getByLabel("Service category")
    .selectOption("Banking and Payments");
  await expect(page.locator(".directory a.provider")).toHaveCount(6);
  await expect(page.locator(".pager span")).toHaveText(
    "1–6 of " +
      catalog.filter((s) => s.category === "Banking and Payments").length,
  );
  await page.getByLabel("Service category").selectOption("");
  await expect(page.locator(".pager span")).toHaveText(/^1–6 of /);
  await page
    .locator(".summary")
    .getByRole("button", { name: /Degraded/ })
    .click();
  await expect(page.locator(".directory a.provider")).toHaveCount(1);
  await expect(page.locator(".directory a.provider")).toHaveText(/ubank/);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/au/services/");
  await expect(page.locator(".directory a.provider")).toHaveCount(
    catalog.length,
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await audit(page);
});
test("disabled feeds explain the missing evidence without a redirect", async ({
  page,
}) => {
  await page.route("**/api/v1/status", (route) =>
    route.fulfill({
      json: {
        generated: new Date().toISOString(),
        reports: merge(null, 0).map((s) => ({
          ...s,
          evidence: "Live checks are not enabled",
        })),
      },
    }),
  );
  await page.goto("/au");
  await expect(page.locator(".warning a")).toHaveAttribute(
    "href",
    "/au/methodology/#freshness",
  );
  await expect(page.locator(".map .bottom")).toContainText("No current data");
  await expect(page.locator(".counts .state4 strong")).toHaveText(
    String(catalog.length),
  );
  await page.getByRole("searchbox").fill("Telstra");
  await expect(page.locator(".directory a.provider")).toHaveCount(0);
  await expect(page.locator("main a[href^='https:']")).toHaveCount(0);
  await audit(page);
});

test("industry, city, coverage and sorting controls use the same results", async ({
  page,
}) => {
  await respond(page);
  await page.goto("/au/services/");
  const list = page.locator(".directory a.provider");
  const groups = page.locator(".industry");
  await expect(groups).toHaveCount(
    new Set(catalog.map((s) => s.category)).size,
  );
  await groups.first().locator("summary").click();
  await expect(groups.first().locator("a").first()).toBeHidden();
  await groups.first().locator("summary").click();
  await page
    .getByRole("combobox", { name: "Sort services" })
    .selectOption("status");
  await expect(list.first()).toContainText("Canva");
  await page.getByLabel("Feed coverage").selectOption("global");
  await expect(list).toHaveCount(
    catalog.filter((s) => s.market === "global").length,
  );
  await expect(page.locator(".map")).toHaveCount(0);
  await page
    .getByLabel("Filter by state or territory")
    .selectOption({ label: "Melbourne, VIC" });
  await expect(list).toHaveCount(1);
  await expect(list).toContainText("Telair");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Map service").selectOption("telair");
  const nsw = page.getByRole("button", { name: /New South Wales/ });
  await expect(nsw).toHaveClass("state0");
  await page.getByLabel("Map service").selectOption("ubank");
  await expect(nsw).toHaveClass("state1");
  await nsw.press("Enter");
  await expect(nsw).toHaveClass("state1");
  await expect(nsw).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Map service").selectOption("");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.screenshot({
    path: "test-results/industries.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 850 });
  await page.getByRole("button", { name: "Use dark mode" }).click();
  await page.screenshot({
    path: "test-results/industries-dark.png",
    fullPage: true,
  });
  await audit(page);
});

test("local artwork and integration results lead to the correct reporting provider", async ({
  page,
}) => {
  await respond(page);
  await page.goto("/au/services/");
  for (const slug of ["wise", "shopify", "github", "dropbox"]) {
    await expect(page.locator(".provider .mark." + slug + " path")).toHaveCount(
      1,
    );
  }
  const search = page.getByRole("searchbox");
  await search.fill("PayWay");
  await expect(page.locator(".directory a.provider")).toHaveCount(1);
  await expect(page.locator(".directory a.provider")).toContainText(
    "Via Qvalent",
  );
  await search.fill("Cloudflare");
  await expect(page.locator(".directory .mark.cloudflare path")).toHaveCount(2);
  await page.locator(".suggest a").filter({ hasText: "Lightning IP" }).click();
  await expect(page).toHaveURL(/lightning-ip\/#cloudflare$/);
  await expect(page.locator("#cloudflare .badge")).toHaveText("Operational");
});

test("footer links explain coverage and lead back to in-app evidence", async ({
  page,
}) => {
  await respond(page);
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto("/au");
  const footer = page.getByRole("navigation", { name: "Footer" });
  const credit = page.locator("footer .credit");
  await expect(
    credit.getByRole("link", { name: "Camilo Oviedo" }),
  ).toHaveAttribute("href", "https://www.camilooviedo.com/");
  await expect(credit).toContainText("Camilo Oviedo with the help of AI.");
  await expect(footer.getByRole("link", { name: "About" })).toHaveAttribute(
    "href",
    "/au/about/",
  );
  await footer.getByRole("link", { name: "Australian feeds" }).click();
  await expect(page).toHaveURL(/methodology\/#australia$/);
  await expect(page.locator("#australia")).toBeInViewport();
  await page.screenshot({ path: "test-results/sources-320.png" });
  for (const link of await footer.locator('a[href*="#"]').all()) {
    const href = await link.getAttribute("href");
    await expect(page.locator("#" + href!.split("#")[1])).toHaveCount(1);
  }
  await expect(page.locator(".sources li")).toHaveCount(catalog.length);
  for (const s of catalog) {
    const row = page.locator(
      'section[aria-labelledby="' + s.market + '"] #' + s.slug,
    );
    await expect(
      row.getByRole("link", { name: s.name, exact: true }),
    ).toHaveAttribute("href", "/au/services/" + s.slug + "/");
    await expect(
      row.getByRole("link", { name: s.name + " summary JSON" }),
    ).toHaveAttribute(
      "href",
      "https://" + s.host + (s.path ?? "/api/v2/summary.json"),
    );
    const history = row.getByRole("link", {
      name: s.name + " incident history JSON",
    });
    if (s.current_only) await expect(history).toHaveCount(0);
    else
      await expect(history).toHaveAttribute(
        "href",
        "https://" + s.host + "/api/v2/incidents.json",
      );
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page
    .locator("#ubank")
    .getByRole("link", { name: "ubank", exact: true })
    .click();
  await expect(page.locator(".evidence")).toContainText("Valid until");
  await page.getByRole("link", { name: "Source and coverage" }).click();
  await expect(page.locator("#ubank")).toBeInViewport();
  await audit(page);
});

test("support, disclosure and privacy links use the correct inboxes", async ({
  page,
}) => {
  await respond(page);
  for (const market of ["au", "global"]) {
    for (const section of ["about", "security", "privacy"]) {
      await page.goto(`/${market}/${section}/`);
      const address =
        section === "privacy"
          ? "privacy@outacheck.com"
          : "support@outacheck.com";
      const link = page.locator('a[href^="mailto:"]');
      await expect(link).toHaveText(address);
      await expect(link).toHaveAttribute("href", "mailto:" + address);
    }
  }
});

test("all public routes and metadata", async ({ page }) => {
  test.setTimeout(90000);
  await respond(page);
  for (const [route, title] of Object.entries(pages)) {
    const res = await page.goto("/au/" + route + "/");
    await audit(page);
    expect(res?.ok()).toBeTruthy();
    expect(res?.headers()["content-security-policy"]).not.toContain(
      "unsafe-inline",
    );
    await expect(page).toHaveTitle(new RegExp(title));
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
      "href",
      "https://outacheck.com/au/" + route + "/",
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  }
});

test("all country codes route from the root, preserving search and explicit choices", async ({
  request,
}) => {
  const { countries } = await import("../lib/routes");
  for (const code of [...countries, "xx", "t1", "zz", ""]) {
    const response = await request.get("/?ref=one%20two&lang=en", {
      headers: code ? { "CF-IPCountry": code.toUpperCase() } : {},
      maxRedirects: 0,
    });
    const expected = countries.includes(code) ? code : "global";
    expect(response.status()).toBe(302);
    expect(response.headers().location).toBe(
      "/" + expected + "?ref=one%20two&lang=en",
    );
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
  for (const [path, status, location] of [
    ["/services/canva/", 302, "/co/services/canva/"],
    ["/services/ubank/", 308, "/au/services/ubank/"],
    ["/nz", 200, undefined],
    ["/zz", 404, undefined],
    ["/co/services/ubank/", 404, undefined],
    ["/robots.txt", 200, undefined],
    ["/sitemap.xml", 200, undefined],
  ] as const) {
    const res = await request.get(path, {
      headers: { "CF-IPCountry": "CO" },
      maxRedirects: 0,
    });
    expect(res.status(), path).toBe(status);
    expect(res.headers().location).toBe(location);
  }
});

test("international views keep their prefix and show global evidence only", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await respond(page);
  await page.setExtraHTTPHeaders({ "CF-IPCountry": "CO" });
  await page.goto("/");
  await expect(page).toHaveURL(/\/co$/);
  await expect(page.getByText("Global example in WA")).toBeVisible();
  await expect(page.getByText("Example in NSW", { exact: true })).toHaveCount(
    0,
  );
  await expect(page.locator(".hero p")).toContainText("Colombia");
  await expect(page.locator(".map")).toHaveCount(0);
  await expect(page.locator(".summary .state2 strong")).toHaveText("1");
  await expect(page.locator("header .brand")).toHaveText("outacheck");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    "https://outacheck.com/global",
  );
  await expect(page.getByLabel("Country or territory")).toHaveValue("co");
  await page.screenshot({ path: "test-results/colombia.png" });
  await audit(page);
  await page.getByRole("button", { name: "Outage", exact: false }).click();
  await expect(page.locator(".directory a.provider")).toHaveCount(1);
  await page.locator(".directory a.provider").click();
  await expect(page).toHaveURL(/\/co\/services\/canva\/$/);
  await page.getByLabel("Country or territory").selectOption("nz");
  await expect(page).toHaveURL(/\/nz\/services\/canva\/$/);
  await expect(page.getByLabel("Country or territory")).toHaveValue("nz");
  await page.getByRole("link", { name: "Source and coverage" }).click();
  await expect(page).toHaveURL(/\/nz\/methodology\/#canva$/);
  await expect(page.locator(".sources li")).toHaveCount(
    catalog.filter((s) => s.market === "global").length,
  );
  await expect(page.locator("#australia")).toHaveCount(0);
  await expect(page.locator("#canva a").first()).toHaveAttribute(
    "href",
    "/nz/services/canva/",
  );
  await page.locator("header .brand").click();
  await expect(page).toHaveURL(/\/nz$/);
  await expect(page.locator(".hero p")).toContainText("New Zealand");
  await page.setViewportSize({ width: 320, height: 840 });
  await page.getByRole("button", { name: "Use dark mode" }).click();
  await page.screenshot({ path: "test-results/nz-dark-320.png" });
  await audit(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.getByLabel("Country or territory").selectOption("au");
  await expect(page).toHaveURL(/\/au$/);
  await expect(page.locator(".map")).toBeVisible();
  await page.goto("/au/services/ubank/");
  await page.getByLabel("Country or territory").selectOption("jp");
  await expect(page).toHaveURL(/\/jp\/services\/$/);
  await expect(page.locator(".directory a.provider")).toHaveCount(
    catalog.filter((s) => s.market === "global").length,
  );
  expect(errors).toEqual([]);
});
