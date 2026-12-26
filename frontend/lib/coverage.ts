import {
  regions,
  states,
  type Incident,
  type Service,
  type State,
  type Status,
} from "./data";

// City choices are report filters, never claims of coverage at a street address.
export const cities = [
  ["Adelaide", "SA", "5000"],
  ["Brisbane", "QLD", "4000"],
  ["Canberra", "ACT", "2600"],
  ["Darwin", "NT", "0800"],
  ["Hobart", "TAS", "7000"],
  ["Melbourne", "VIC", "3000"],
  ["Perth", "WA", "6000"],
  ["Sydney", "NSW", "2000"],
] as const;

export const severity: Status[] = [
  "Service Outage",
  "Degraded Performance",
  "Scheduled Maintenance",
  "Unknown",
  "Operational",
];

export function worst(values: Status[]): Status {
  return severity.find((s) => values.includes(s)) ?? "Unknown";
}

export function mentions(e: Incident, region: State) {
  const title = e.title.toLowerCase();
  return (
    e.locations.includes(region) ||
    title.includes(states[region].toLowerCase()) ||
    cities.some(
      ([name, r]) =>
        r === region && new RegExp("\\b" + name + "\\b", "i").test(e.title),
    )
  );
}

// These feeds cover a single jurisdiction. Other feeds need explicit component matches.
const jurisdictions: Partial<Record<string, State>> = {
  "data-wa": "WA",
  "nsw-lrs": "NSW",
  macquarie: "NSW",
};
const genisysRegions: State[][] = [
  ["NSW", "ACT", "NT"],
  ["VIC", "TAS", "SA"],
  ["QLD"],
];
const pexaGroups = [
  "Workspace Creation, Document Preparation & Lodgement Services",
  "Stamp Duty Services",
];

// Only reviewed combinations of publisher, component group and leaf identify a region.
export function componentRegions(slug: string, name: string): State[] {
  if (slug === "lightning-ip" && name === "IP Voice · IP Voice - NSW Server")
    return ["NSW"];
  if (slug === "genisys")
    return (
      genisysRegions.find((group) =>
        ["NBN", "Fibre"].some(
          (type) =>
            name ===
            "Network Connectivity (Australia) · " +
              group.join(" / ") +
              " - " +
              type +
              " Service",
        ),
      ) ?? []
    );
  return regions.filter((r) => {
    if (slug === "telair") return name.startsWith(r + " Data · " + r + " - ");
    if (slug === "myowntel")
      return name.startsWith(r + " - Internet Services · " + r + " - ");
    if (slug === "ix-australia")
      return r !== "NT" && name === "Peering Fabric · " + r + "-IX";
    if (slug === "pexa")
      return pexaGroups.some((group) => name === group + " · " + r);
    return false;
  });
}

export function regionalParts(s: Service, region: State) {
  return s.components.filter((c) =>
    componentRegions(s.slug, c.name).includes(region),
  );
}

function linkedToRegion(slug: string, name: string, region: State) {
  // Incident components omit their group. PEXA uses the state code for both groups.
  if (slug === "pexa") return name === region;
  if (slug === "telair" || slug === "myowntel")
    return name.startsWith(region + " - ");
  if (slug === "ix-australia")
    return region !== "NT" && name === region + "-IX";
  if (slug === "lightning-ip")
    return region === "NSW" && name === "IP Voice - NSW Server";
  return (
    slug === "genisys" &&
    componentRegions(
      slug,
      "Network Connectivity (Australia) · " + name,
    ).includes(region)
  );
}

export function here(e: Incident, s: Service, region: State | "", city = "") {
  if (!region) return true;
  if (s.market !== "australia") return false;
  if (jurisdictions[s.slug]) return jurisdictions[s.slug] === region;
  if (city) {
    const words = (text: string) =>
      " " +
      text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim() +
      " ";
    if (words(e.title).includes(words(city))) return true;
  }
  return (
    mentions(e, region) ||
    e.components.some((name) => linkedToRegion(s.slug, name, region))
  );
}

export function isLocal(s: Service, region: State, city = "") {
  return (
    s.market === "australia" &&
    !!s.observed &&
    !!s.expires &&
    s.evidence !== "Last check has expired" &&
    (jurisdictions[s.slug] === region ||
      regionalParts(s, region).length > 0 ||
      s.events.some((e) => here(e, s, region, city)))
  );
}

export function regionalReading(services: Service[], region: State, city = "") {
  const signals: Status[] = [];
  let reports = 0;
  for (const s of services) {
    if (
      s.market !== "australia" ||
      !s.observed ||
      !s.expires ||
      s.evidence === "Last check has expired"
    )
      continue;
    if (jurisdictions[s.slug]) {
      if (jurisdictions[s.slug] === region) {
        signals.push(s.status);
        reports += s.events.filter(
          (e) =>
            !e.resolved &&
            (e.kind === "incident" ||
              e.stage === "In progress" ||
              e.stage === "Verifying"),
        ).length;
      }
      continue;
    }
    const parts = regionalParts(s, region);
    signals.push(...parts.map((c) => c.status));
    for (const e of s.events) {
      if (e.resolved || !here(e, s, region, city)) continue;
      if (e.kind === "maintenance") {
        if (e.stage !== "In progress" && e.stage !== "Verifying") continue;
        signals.push("Scheduled Maintenance");
      } else {
        // A report can mention a region without establishing an outage there.
        // Do not borrow the state of unrelated components or paint a conflict green.
        const linked = s.components.filter((c) => {
          const locations = componentRegions(s.slug, c.name);
          return (
            e.components.some(
              (name) => c.name === name || c.name.endsWith(" · " + name),
            ) &&
            (!locations.length || locations.includes(region))
          );
        });
        const impact = worst(linked.map((c) => c.status));
        signals.push(impact === "Operational" ? "Unknown" : impact);
      }
      reports++;
    }
  }
  return { status: worst(signals), reports, hasEvidence: signals.length > 0 };
}

export const connections = [
  {
    slug: "granicus",
    key: "opencities",
    label: "OpenCities",
    component: "govAccess - Website and Content · OpenCities",
  },
  {
    slug: "granicus",
    key: "openforms",
    label: "OpenForms",
    component: "govService · OpenForms",
  },
  {
    slug: "granicus",
    key: "engagementhq",
    label: "EngagementHQ ANZ",
    component: "govDelivery - EngagementHQ · EHQ - ANZ",
  },
  {
    slug: "lightning-ip",
    key: "cloudflare",
    label: "Cloudflare DNS",
    component: "Business Systems · Cloudflare DNS",
  },
  {
    slug: "discord",
    key: "cloudflare",
    label: "Cloudflare",
    component: "Third-party · CloudFlare",
  },
  {
    slug: "pinch",
    key: "myob",
    label: "MYOB",
    component: "Integrations · MYOB",
  },
  {
    slug: "sentrian",
    key: "office",
    label: "Microsoft Office 365",
    component: "Microsoft - Office 365",
  },
  {
    slug: "tyro",
    key: "medicare",
    label: "Medicare Easyclaim",
    component: "Medicare Easyclaim",
  },
  {
    slug: "medirecords",
    key: "medicare",
    label: "Medicare claiming",
    component: "Claiming Services · Medicare",
  },
  {
    slug: "medirecords",
    key: "my-health-record",
    label: "My Health Record",
    component: "Australian Digital Health Agency Services · My Health Record",
  },
  {
    slug: "qvalent",
    key: "payway",
    label: "PayWay",
    component: "PayWay · PayWay: General",
  },
  {
    slug: "qvalent",
    key: "payway-payto",
    label: "PayWay PayTo billers",
    component: "PayWay · PayWay: PayTo Billers",
  },
];

export const games = [
  { slug: "epic-games", key: "fortnite", label: "Fortnite" },
  { slug: "epic-games", key: "rocket-league", label: "Rocket League" },
  { slug: "epic-games", key: "fall-guys", label: "Fall Guys" },
];

export function gameParts(s: Service, label: string) {
  return s.components.filter((part) => part.name.startsWith(label + " · "));
}

export function matchedConnection(s: Service, search: string) {
  const term = search.toLowerCase().trim();
  if (term.length < 3 || s.name.toLowerCase().includes(term)) return;
  return [...connections, ...games].find(
    (c) => c.slug === s.slug && c.label.toLowerCase().includes(term),
  );
}

export function resultStatus(s: Service, query: string): Status {
  const match = matchedConnection(s, query);
  if (!match) return s.status;
  if (s.slug === "epic-games") {
    const status = worst(gameParts(s, match.label).map((part) => part.status));
    return status === "Operational" &&
      (s.status === "Unknown" || s.events.some((e) => e.kind === "incident"))
      ? "Unknown"
      : status;
  }
  const values = connections
    .filter(
      (c) =>
        c.slug === s.slug &&
        (c.key === match.key ||
          (match.key === "payway" && c.key === "payway-payto")),
    )
    .map(
      (entry) =>
        s.components.find((c) => c.name === entry.component)?.status ??
        "Unknown",
    );
  return worst(values);
}
