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
  componentRegions,
  isLocal,
  resultStatus,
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
        componentRegions("telair", region + " Data · " + region + " - NBN"),
      ).toEqual([region]);
    expect(componentRegions("telair", "WA Data · VIC - NBN")).toEqual([]);
    expect(regionalReading([feed], "VIC").status).toBe("Operational");
    expect(regionalReading([feed], "WA").status).toBe("Unknown");
    expect(regionalReading([{ ...feed, market: "global" }], "VIC").status).toBe(
      "Unknown",
    );
    expect(regionalReading([{ ...feed, slug: "xero" }], "VIC").status).toBe(
      "Unknown",
    );
  });
  it("recognises regional services and shared groups without inventing coverage", () => {
    for (const r of regions) {
      expect(
        componentRegions(
          "myowntel",
          r + " - Internet Services · " + r + " - NBN",
        ),
      ).toEqual([r]);
      expect(
        componentRegions("ix-australia", "Peering Fabric · " + r + "-IX"),
      ).toEqual(r === "NT" ? [] : [r]);
      expect(componentRegions("pexa", "Stamp Duty Services · " + r)).toEqual([
        r,
      ]);
    }
    expect(
      componentRegions("myowntel", "WA - Internet Services · ACT - NBN"),
    ).toEqual([]);
    expect(componentRegions("pexa", "Unrelated · VIC")).toEqual([]);
    expect(
      componentRegions(
        "genisys",
        "Network Connectivity (Australia) · NSW / ACT / NT - NBN Service",
      ),
    ).toEqual(["NSW", "ACT", "NT"]);
    expect(
      componentRegions(
        "genisys",
        "Network Connectivity (Australia) · VIC / TAS / SA - Fibre Service",
      ),
    ).toEqual(["VIC", "TAS", "SA"]);
    const wa = { ...network("Service Outage"), slug: "data-wa" };
    expect(isLocal(wa, "WA")).toBe(true);
    expect(regionalReading([wa], "WA").status).toBe("Service Outage");
    expect(regionalReading([wa], "VIC").hasEvidence).toBe(false);
    expect(isLocal({ ...wa, evidence: "Last check has expired" }, "WA")).toBe(
      false,
    );
    expect(
      regionalReading([{ ...wa, market: "global" }], "WA").hasEvidence,
    ).toBe(false);
    expect(regionalReading([{ ...wa, slug: "nsw-lrs" }], "NSW").status).toBe(
      "Service Outage",
    );
  });
  it("uses the selected state's PEXA components and linked notices", () => {
    const service: Service = {
      ...network("Service Outage"),
      slug: "pexa",
      components: [
        { name: "Stamp Duty Services · SA", status: "Operational" },
        { name: "Stamp Duty Services · TAS", status: "Service Outage" },
      ],
    };
    service.events = [
      {
        title: "Example",
        kind: "incident",
        locations: [],
        components: ["TAS"],
      } as unknown as Incident,
    ];
    expect(regionalReading([service], "SA")).toMatchObject({
      status: "Operational",
      reports: 0,
    });
    expect(regionalReading([service], "TAS")).toMatchObject({
      status: "Service Outage",
      reports: 1,
    });
    expect(isLocal(service, "NT")).toBe(false);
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
it("separates games in Epic's feed and keeps missing or conflicting reports unknown", () => {
  const service: Service = {
    ...network("Service Outage"),
    slug: "epic-games",
    market: "global",
    name: "Epic Games",
    components: [
      { name: "Fortnite · Login", status: "Operational" },
      { name: "Fortnite · Matchmaking", status: "Degraded Performance" },
      { name: "Fall Guys · Login", status: "Service Outage" },
    ],
  };
  expect(resultStatus(service, "Fortnite")).toBe("Degraded Performance");
  expect(resultStatus(service, "Rocket League")).toBe("Unknown");
  expect(resultStatus(service, "Fall Guys")).toBe("Service Outage");
  expect(
    resultStatus(
      {
        ...service,
        status: "Unknown",
        components: service.components.slice(0, 1),
      },
      "Fortnite",
    ),
  ).toBe("Unknown");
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
