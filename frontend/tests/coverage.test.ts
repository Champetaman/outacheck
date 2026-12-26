import { describe, it, expect } from "vitest";
import {
  merge,
  type Service,
  type Incident,
  type Status,
  regions,
} from "../lib/data";
import {
  here,
  regionalReading,
  matchedConnection,
  connections,
  componentState,
} from "../lib/coverage";

function network(status: Status): Service {
  return {
    ...merge(null, 0).find((s) => s.slug === "telair")!,
    status,
    observed: new Date(0).toISOString(),
    expires: new Date(500).toISOString(),
    components: [{ name: "VIC Data · VIC - Fibre", status }],
  };
}

describe("regional evidence", () => {
  it("only uses explicit Australian component locations", () => {
    const feed = network("Operational");
    for (const region of regions)
      expect(
        componentState("telair", region + " Data · " + region + " - NBN"),
      ).toBe(region);
    expect(componentState("telair", "WA Data · VIC - NBN")).toBeUndefined();
    expect(regionalReading([feed], "VIC").status).toBe("Operational");
    expect(regionalReading([feed], "WA").status).toBe("Unknown");
    expect(regionalReading([{ ...feed, market: "global" }], "VIC").status).toBe(
      "Unknown",
    );
    expect(regionalReading([{ ...feed, slug: "xero" }], "VIC").status).toBe(
      "Unknown",
    );
  });
  it("prefers outages, degradation and maintenance and never infers availability from silence", () => {
    const values: Status[] = [
      "Operational",
      "Unknown",
      "Scheduled Maintenance",
      "Degraded Performance",
      "Service Outage",
    ];
    const feeds: Service[] = [];
    for (const status of values) {
      feeds.push(network(status));
      expect(regionalReading(feeds, "VIC").status).toBe(status);
    }
    const expired = merge(
      { generated: new Date(0).toISOString(), reports: feeds.slice(-1) },
      500,
    );
    expect(regionalReading(expired, "VIC")).toMatchObject({
      status: "Unknown",
      hasEvidence: false,
    });
  });
  it("keeps future work, unrelated components and global city mentions off the map", () => {
    const feed = network("Service Outage");
    const event = {
      title: "Sydney",
      locations: [],
      components: ["VIC - Fibre"],
      kind: "maintenance",
      stage: "Scheduled",
    } as unknown as Incident;
    feed.events = [event];
    expect(here(event, feed, "NSW")).toBe(true);
    expect(here(event, { ...feed, market: "global" }, "NSW")).toBe(false);
    expect(regionalReading([feed], "NSW").hasEvidence).toBe(false);
    event.stage = "In progress";
    expect(regionalReading([feed], "NSW").status).toBe("Scheduled Maintenance");
    event.kind = "incident";
    expect(regionalReading([feed], "NSW").status).toBe("Unknown");
  });
});
it("finds integrations only through the reporting provider", () => {
  const services = merge(null, 0);
  for (const entry of connections) {
    const feed = services.find((s) => s.slug === entry.slug)!;
    expect(matchedConnection(feed, entry.label)?.key).toBe(entry.key);
  }
  expect(services.find((s) => s.slug === "payway")).toBeUndefined();
  expect(
    services.filter((s) => matchedConnection(s, "payway")).map((s) => s.slug),
  ).toEqual(["qvalent"]);
});
