import { countries, countryCode, publicPaths } from "../lib/routes";
import { describe, it, expect } from "vitest";
import {
  merge,
  lookup,
  stamp,
  measures,
  matchService,
  day,
  type Incident,
} from "../lib/data";
import { catalog, categories } from "../lib/data";

describe("directory coverage", () => {
  it("offers exactly the categories represented by current feeds", () => {
    expect(categories).toEqual(
      [...new Set(catalog.map((s) => s.category))].sort(),
    );
    expect(new Set(catalog.map((s) => s.market))).toEqual(
      new Set(["australia", "global"]),
    );
  });
  it("keeps unknown services in the catalogue and excludes unexpected reports", () => {
    const foreign = { ...merge(null, 0)[0], slug: "foreign" };
    const rows = merge(
      { generated: new Date(0).toISOString(), reports: [foreign] },
      0,
    );
    expect(rows.map((s) => s.slug)).toEqual(catalog.map((s) => s.slug));
    expect(rows.every((s) => s.status === "Unknown")).toBe(true);
  });
});
describe("public data", () => {
  it("preserves leading zero postcodes", () => {
    expect(lookup("0800\tDarwin\tNT", "0800")[0].region).toBe("NT");
  });
  it("supports organisation and service queries", () => {
    expect(matchService(merge(null, 0)[1], "EFTPOS")).toBe(true);
  });
  it("formats dates and daylight saving", () => {
    expect(stamp("2026-01-01T14:00:00Z", "Sydney")).toMatch(
      /02\/01\/2026.*1:00/i,
    );
    expect(stamp("2026-07-01T14:00:00Z", "Sydney")).toMatch(
      /02\/07\/2026.*12:00/i,
    );
    expect(stamp("2026-01-01T14:00:00Z", "Perth")).toMatch(
      /01\/01\/2026.*10:00/i,
    );
  });
  it("expires the entire live view", () => {
    const report = merge(null, 0)[0];
    const data = {
      generated: new Date(0).toISOString(),
      reports: [
        {
          ...report,
          observed: new Date(0).toISOString(),
          expires: new Date(100).toISOString(),
          status: "Operational" as const,
          events: [{} as Incident],
        },
      ],
    };
    expect(merge(data, 99)[0].status).toBe("Operational");
    expect(merge(data, 100)[0].events).toEqual([]);
    expect(merge(data, 100)[0].status).toBe("Unknown");
  });
  it("never uses ticket length as downtime and merges overlapping intervals", () => {
    const iso = (n: number) => new Date(n).toISOString();
    const incident = {
      kind: "incident",
      started: iso(1),
      resolved: iso(200),
    } as Incident;
    expect(measures([incident], day, 30).down).toBeNull();
    const m = measures(
      [
        { ...incident, outage_start: iso(10), outage_end: iso(50) },
        { ...incident, outage_start: iso(30), outage_end: iso(90) },
      ],
      day,
      30,
    );
    expect(m.down).toBe(80);
    expect(m.mean).toBe(50);
    expect(m.count).toBe(2);
  });
});

describe("country paths", () => {
  it("accepts assigned codes and rejects unknown locations and unsafe input", () => {
    expect(new Set(countries).size).toBe(250);
    for (const code of countries) {
      expect(code).toMatch(/^[a-z]{2}$/);
      expect(countryCode(code.toUpperCase())).toBe(code);
    }
    for (const code of [
      "AU",
      "NZ",
      "CO",
      "GB",
      "US",
      "JP",
      "TW",
      "BR",
      "ZA",
      "XK",
    ])
      expect(countryCode(code)).toBe(code.toLowerCase());
    for (const value of [
      undefined,
      "",
      "XX",
      "ZZ",
      "T1",
      "UK",
      "en-AU",
      "https://example.com",
      "../au",
      "au/nz",
    ])
      expect(countryCode(value)).toBe("global");
  });
  it("publishes one canonical URL per coverage group and supported page", () => {
    const paths = publicPaths(catalog);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain("/au");
    expect(paths).toContain("/global");
    for (const { market, slug } of catalog) {
      expect(paths).toContain("/au/services/" + slug + "/");
      expect(paths.includes("/global/services/" + slug + "/")).toBe(
        market === "global",
      );
    }
  });
});
