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

// Match only reviewed regional component names. For example, SA on Xero means South Africa.
export function componentState(slug: string, name: string): State | undefined {
  if (slug === "lightning-ip" && name === "IP Voice · IP Voice - NSW Server")
    return "NSW";
  if (slug !== "telair") return;
  return regions.find((r) => name.startsWith(r + " Data · " + r + " - "));
}

export function here(e: Incident, s: Service, region: State | "", city = "") {
  if (!region) return true;
  if (s.market !== "australia") return false;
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
    (s.slug === "telair" &&
      e.components.some((c) => c.startsWith(region + " - ")))
  );
}

export function isLocal(s: Service, region: State, city = "") {
  return (
    s.market === "australia" &&
    s.evidence !== "Last check has expired" &&
    (s.components.some((c) => componentState(s.slug, c.name) === region) ||
      s.events.some((e) => here(e, s, region, city)))
  );
}

export function regionalReading(services: Service[], region: State) {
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
    const parts = s.components.filter(
      (c) => componentState(s.slug, c.name) === region,
    );
    signals.push(...parts.map((c) => c.status));
    for (const e of s.events) {
      if (e.resolved || !here(e, s, region)) continue;
      if (e.kind === "maintenance") {
        if (e.stage !== "In progress" && e.stage !== "Verifying") continue;
        signals.push("Scheduled Maintenance");
      } else {
        // A report can mention a region without establishing an outage there.
        // Do not borrow the state of unrelated components or paint a conflict green.
        const linked = s.components.filter(
          (c) =>
            e.components.some(
              (name) => c.name === name || c.name.endsWith(" · " + name),
            ) &&
            (!componentState(s.slug, c.name) ||
              componentState(s.slug, c.name) === region),
        );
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

export function matchedConnection(s: Service, search: string) {
  const term = search.toLowerCase().trim();
  if (term.length < 3 || s.name.toLowerCase().includes(term)) return;
  return connections.find(
    (c) => c.slug === s.slug && c.label.toLowerCase().includes(term),
  );
}

export function resultStatus(s: Service, query: string): Status {
  const match = matchedConnection(s, query);
  if (!match) return s.status;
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
