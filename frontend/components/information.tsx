import { Link } from "./shell";
import { catalog } from "@/lib/data";
import { pages, type Market, type Section } from "@/lib/routes";

function SupportEmail() {
  return <a href="mailto:support@outacheck.com">support@outacheck.com</a>;
}

function Sources({ market }: { market: "australia" | "global" }) {
  const feeds = catalog
    .filter((s) => s.market === market)
    .sort((a, b) => a.name.localeCompare(b.name, "en-AU"));
  return (
    <section aria-labelledby={market}>
      <h2 id={market}>
        {market === "australia" ? "Australian" : "Global"} feeds{" "}
        <span>({feeds.length})</span>
      </h2>
      <ul className="sources">
        {feeds.map((s) => (
          <li key={s.slug} id={s.slug}>
            <div>
              <Link href={"/services/" + s.slug + "/"}>{s.name}</Link>
              <span>{s.scope}</span>
            </div>
            <div>
              <span>Expires after {s.freshness / 60} min</span>
              <a
                rel="noreferrer"
                href={"https://" + s.host + (s.path ?? "/api/v2/summary.json")}
                aria-label={s.name + " summary JSON"}
              >
                Summary
              </a>
              {s.current_only ? (
                " · Current only"
              ) : (
                <>
                  {" · "}
                  <a
                    rel="noreferrer"
                    href={"https://" + s.host + "/api/v2/incidents.json"}
                    aria-label={s.name + " incident history JSON"}
                  >
                    History
                  </a>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Information({
  section,
  market,
}: {
  section: Section;
  market: Market;
}) {
  const australian = market === "au";
  return (
    <article className="prose">
      <Link href="/">Overview</Link>
      <h1>{pages[section]}</h1>
      {section === "about" && (
        <>
          <p>
            outacheck helps people check what is working during a disruption and
            see what providers have reported over time. Anyone can use it free
            of charge, without an account.
          </p>
          <p>
            Built in Melbourne by Camilo Oviedo with the help of AI. We are
            independent of government agencies and the organisations listed
            here. Providers do not pay for placement.
          </p>
          <Link href="/methodology/">How we check services</Link>
          <h2>Contact us</h2>
          <p>
            For help with outacheck or to report an error, email{" "}
            <SupportEmail />. For help with your account or connection, contact
            your provider.
          </p>
        </>
      )}
      {section === "methodology" && (
        <>
          <p>
            We use official provider feeds that report the current state of a
            service. You can check each service here, including the evidence
            behind its status.
          </p>
          <nav className="source-index" aria-label="Source guide">
            {australian && <a href="#australia">Australian feeds</a>}
            <a href="#global">Global feeds</a>
            {australian && <a href="#locations">Map and postcodes</a>}
          </nav>
          <h2 id="labels">What the labels mean</h2>
          <p>
            We check a provider’s public reports. Operational requires an
            explicit all-clear for the service or its listed components. An open
            incident can keep the overall status Unknown even when every
            component is operational. A service outage includes partial or major
            outages. Degraded performance means a component is impaired.
            Scheduled maintenance covers work in progress. Future work appears
            separately.
          </p>
          <p>
            Unknown means we lack current, consistent evidence. A failed request
            cannot extend a check. Expired reports revert to Unknown. A check
            confirms what a provider reported, not the experience at an address.
            Times use{" "}
            {australian
              ? "your selected Australian time zone"
              : "your device’s time zone"}
            .
          </p>
          <h2 id="freshness">When we check</h2>
          <p>
            Your browser checks for updates every minute. When enabled, our
            checks normally run every three minutes for banking and payments and
            every five minutes for other services. Reports expire after ten or
            fifteen minutes respectively. The time a provider last changed a
            report can be earlier than our last check.
          </p>
          <h2 id="coverage">What we cover</h2>
          <p>
            {australian ? (
              <>
                The service overview counts the directory matches. Each total
                shows the Australian (AU) and global shares. Choose Australian
                only for national totals. One organisation can publish separate
                reports for different products. For example, Optus SMS Suite
                covers business messaging. It cannot tell you whether your
                mobile has reception. Global reports can include disruptions
                overseas. Selecting a state or territory hides them.
              </>
            ) : (
              <>
                The global overview counts worldwide provider reports. An
                incident can affect only part of a service. We have no
                country-specific feeds for this view.
              </>
            )}
          </p>
          <p>
            Feeds marked “Current only” have no incident history here.
            Salesforce covers the AUS84 production instance alone.
            {australian &&
              " Xbox covers Microsoft’s Australian service categories and the checks within each one."}{" "}
            Granicus reports council software platforms. It cannot confirm the
            status of an individual council website.
          </p>
          <p>
            A result labelled “Via” covers the named integration as reported by
            that provider. For example, Medicare claiming inside MediRecords
            tells us about that connection only. An integration does not add
            another service to the totals. We exclude manual lookups and
            historical outage registers. Your searches stay in your browser.
          </p>
          <h2>Comparing incident history</h2>
          <p>
            History includes resolved reports that started within 366 days. Each
            source offers a rolling sample of up to 50 recent incidents. The
            display is limited to 250 records per provider. Publishers set their
            own thresholds and can include advisories. We exclude planned
            maintenance and reports with a resolution before the start time from
            incident counts.
          </p>
          <p>
            We count reports by start time. A trend shows six equal intervals,
            oldest first. We combine overlapping confirmed outage intervals for
            recorded downtime and average their individual durations for
            restoration time. Current feeds lack explicit outage intervals. The
            duration of an incident ticket cannot establish downtime. We do not
            calculate uptime or rank providers.
          </p>
          {australian && (
            <>
              <h2 id="locations">Map and postcodes</h2>
              <p>
                Choose a city, suburb or postcode to see reports for its state
                or territory. A regional report may cover a different part of
                the state. The directory shows matching components, notices and
                services specific to that jurisdiction. Open a service for the
                provider’s full report. Genisys groups NSW, ACT and NT together
                and VIC, TAS and SA together. A shared report cannot pinpoint
                which area is affected.
              </p>
              <p>
                Colours reflect state services, regional components and current
                notices that name a state, territory or capital city. We show an
                outage before degraded performance, then maintenance in
                progress. Green requires a verified operational component in
                that region. Grey means evidence is missing or unclear. National
                reports, global feeds and future work cannot colour a state on
                their own.
              </p>
              <p>
                Locality index adapted from{" "}
                <a href="https://download.geonames.org/export/zip/">GeoNames</a>
                , 19/12/2026, under{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/">
                  CC BY 4.0
                </a>
                . Coordinates removed. State boundaries adapted from{" "}
                <a href="https://www.naturalearthdata.com/">Natural Earth</a>.
              </p>
            </>
          )}
          <h2>Official sources</h2>
          <p>
            Select a service to see its status here. Summary and History link to
            the provider’s original JSON data. A listed feed can be switched
            off, in which case we show Unknown.
          </p>
          {australian && <Sources market="australia" />}
          <Sources market="global" />
        </>
      )}
      {section === "privacy" && (
        <>
          <p>
            We do not require registration, request precise location or use
            advertising trackers. Searches and location filtering stay in your
            browser. Only your time zone and colour preference are saved in
            local storage. Clear site data to remove them.
          </p>
          <h2>Country selection</h2>
          <p>
            When you open a link without a country, our hosting provider may
            estimate your country from your network address. We use the country
            code to choose a page. You can change it in the header. The choice
            stays in the address of the page.
          </p>
          <h2>Network requests</h2>
          <p>
            Our server processes a network address to deliver pages and limit
            excessive requests. The application holds rate counters in memory
            for a minute. Application logs omit searches and IP addresses.
            Infrastructure providers may process connection details. External
            websites have their own privacy practices.
          </p>
          <h2>Privacy enquiries</h2>
          <p>
            Send privacy questions or requests to{" "}
            <a href="mailto:privacy@outacheck.com">privacy@outacheck.com</a>.
          </p>
        </>
      )}
      {section === "terms" && (
        <>
          <p>
            This independent information service summarises public provider
            reports. Coverage is partial and information can change. Confirm
            important decisions directly with the provider. This site does not
            provide emergency assistance.
          </p>
          <p>
            Names identify their respective organisations. No listing implies
            endorsement. Do not interfere with the service, evade limits or
            republish source material without permission. These terms do not
            exclude rights that cannot lawfully be excluded.
          </p>
        </>
      )}
      {section === "security" && (
        <>
          <p>
            Report a suspected vulnerability privately to <SupportEmail />.
            Include the affected page, time, impact and safe steps to reproduce
            the issue.
          </p>
          <p>
            Please omit personal information, credentials and payment details.
            Avoid automated load, accessing other people’s data or changing
            systems. Give us time to investigate before sharing details
            publicly.
          </p>
        </>
      )}
    </article>
  );
}
