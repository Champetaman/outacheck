# Source review

Feed validation on 19/12/2026. Catalogue policy and selected candidates reviewed again on 20/12/2026. Only published machine endpoints are ingestion candidates. Public access establishes neither unrestricted reuse nor a guaranteed update interval.

On 26/12/2026 the operator confirmed permission for the original 14 Australian feeds, then the ten global feeds and the nine additional candidates reviewed below, covering automated checks, display and retention. Eight of the nine were added. The approved catalogue has 22 Australian and ten global feeds. Approval is limited to the reviewed product scopes. See the [server instructions](DEPLOYMENT.md#enable-all-approved-feeds) for selection and rollback.

| Source | Access and scope | Decision |
| --- | --- | --- |
| [ubank](https://status.ubank.com.au/api) | Public Statuspage v2, app, payments and banking | Australian feed, `ubank` |
| [Tyro](https://status.tyro.com/api) | Public Statuspage v2, transaction and merchant services | Australian feed, `tyro`, review [website terms](https://www.tyro.com/legal/terms-and-conditions/website-terms/) |
| [Next Telecom](https://status.nexttelecom.com.au/api) | Public Statuspage v2, fibre, NBN and voice | Australian feed, `next-telecom`, for this provider only |
| [Optus SMS Suite](https://status.sms.optus.com.au/api) | Public Statuspage v2, business messaging, includes international components | Australian feed, `optus-sms`, business messaging only |
| [Azupay](https://status.azupay.com.au/api) | Australian payment processing | Australian feed, `azupay` |
| [Pinch Payments](https://status.getpinch.com.au/api) | Australian payment platform | Australian feed, `pinch` |
| [AARNet](https://status.aarnet.edu.au/api) | Australian research and education services, including international connections | Australian feed, `aarnet` |
| [Sentrian](https://status.sentrian.com.au/api) | Australian managed IT services | Australian feed, `sentrian` |
| [Australian Business Register](https://status.abr.gov.au/api) | Australian Business Register online services | Australian feed, `abr` |
| [ABRS online](https://abrsonline.status.ato.gov.au/api) | Australian Business Registry Services | Australian feed, `abrs` |
| [ATO business](https://osb.status.ato.gov.au/api) | Australian Taxation Office online services for business | Australian feed, `ato-business` |
| [ATO tax agents](https://osfa.status.ato.gov.au/api) | Australian Taxation Office online services for agents | Australian feed, `ato-agents` |
| [ATO superannuation](https://sses.status.ato.gov.au/api) | Australian Taxation Office services for super funds | Australian feed, `ato-super` |
| [NowInfinity](https://status.nowinfinity.com.au/api) | Australian business compliance software | Australian feed, `nowinfinity` |
| [Zepto Payments AU](https://status.zeptopayments.com/api) | NPP, PayID, PayTo, direct entry and some New Zealand components | Australian feed, `zepto` |
| [Qvalent](https://qvalent.statuspage.io/api) | Westpac business payments, including PayWay, QuickStream, QuickSuper, PaymentsPlus, iLink, BankRec and a test environment | Australian feed, `qvalent` |
| [Telair](https://status.telair.com.au/api) | Australian internet and voice services with separate data components for all eight states and territories | Australian feed, `telair` |
| [FireNet](https://status.firenet.com.au/api) | Business networks, voice and hosting | Australian feed, `firenet` |
| [Lightning IP](https://lightningip.statuspage.io/api) | Home and business NBN, voice and business systems | Australian feed, `lightning-ip` |
| [Hey You](https://status.heyyou.com.au/api) | Customer and venue ordering and supporting infrastructure | Australian feed, `hey-you` |
| [TurnPoint](https://status.turnpointcare.com.au/api) | Care software, payments and portal | Australian feed, `turnpoint` |
| [MediRecords](https://status.medirecords.com/api) | Australian clinical software, prescribing and claiming integrations | Australian feed, `medirecords` |
| [Wise](https://status.wise.com/api) | Global money transfer services | Global feed, `wise` |
| [Airwallex](https://status.airwallex.com/api) | Global business payments | Global feed, `airwallex` |
| [Canva](https://www.canvastatus.com/api) | Global design platform | Global feed, `canva` |
| [Xero](https://status.xero.com/api) | Global accounting platform, including Australian payroll and tax | Global feed, `xero` |
| [Dropbox](https://status.dropbox.com/api) | Global file storage services | Global feed, `dropbox` |
| [GitHub](https://www.githubstatus.com/api) | Global software development platform | Global feed, `github` |
| [Atlassian Jira](https://jira-software.status.atlassian.com/api) | Global Jira cloud services | Global feed, `jira` |
| [Discord](https://discordstatus.com/api) | Global communication services, including Sydney | Global feed, `discord` |
| [Shopify](https://www.shopifystatus.com/api) | Global commerce platform | Global feed, `shopify` |
| [Lightspeed](https://status.lightspeedhq.com/api) | Global retail and hospitality products, including Australia | Global feed, `lightspeed` |
| [Telstra](https://www.telstra.com.au/outages) and [register](https://www.telstra.com.au/outages/outage-register) | Public HTML, personalised checks may require sign-in. Register covers qualifying restored outages from 31/03/2026 | Excluded |
| [Optus](https://www.optus.com.au/living-network/service-status/national-outage-register) | Historical records with a CSV export. The publisher refers current queries to a separate checker | Excluded |
| [Vodafone](https://www.vodafone.com.au/network/status/outage-register) | Public historical page advertises CSV. File schema and entitlement unverified | Excluded |
| [nbn](https://www.nbnco.com.au/utility/major-significant-local-outages-register) | Public HTML table for major and significant local events from 31/03/2026 including carryovers | Excluded |
| [CommBank](https://www.commbank.com.au/support/service-updates.html) | Public HTML service updates and planned work | Excluded |
| [Transport Victoria](https://opendata.transport.vic.gov.au/dataset/gtfs-realtime) | CC BY 4.0, realtime GTFS-RT protocol buffers. KeyID required, 24 calls per minute per listed mode | Deferred, requires key and route mapping |
| [Translink](https://translink.com.au/about-translink/open-data) | CC BY 4.0, GTFS-RT v2 protobuf, no authentication. Realtime, no fixed guarantee assumed | Deferred, needs alert and route attribution |

All 32 catalogue sources returned HTTP 200 for /api/v2/summary.json and /api/v2/incidents.json without credentials during their respective reviews. [Atlassian documents the public Status API](https://support.atlassian.com/statuspage/docs/what-are-the-different-apis-under-statuspage/). Updates are publisher-driven. The Statuspage robots policies reviewed restrict crawling of /api/ and /embed/. No crawling or HTML extraction. Keep each publisher’s permission and any limits on polling, display and retention with the operator’s records. Disable a feed if permission is withdrawn.

Summary component states are explicit. Scheduled work is separate. Incident history is a rolling sample of up to 50 recent reports per fetch. Reports can include advisories. No completeness, uptime or ranking is implied.

## Review on 26/12/2026

Each new feed publishes Statuspage v2 JSON. All eight pinned summaries and incident histories passed the restricted transport and parser checks. Freshness uses the response date, cache age and local validity window below. There is no assumed publication schedule. The operator keeps the approval records. No sampled payloads ship.

[PayWay support](https://www.payway.com.au/docs/support/) refers to Qvalent. The [Qvalent page](https://qvalent.statuspage.io/) reports both PayWay General and PayTo Billers. The separate [PayWay page](https://payway.statuspage.io/) has different components, no qualifying recent history and no verified Australian publisher attribution. We excluded that page. Searches use the two PayWay components on Qvalent, with one provider, one incident history and one national count. Two reversed Qvalent history intervals were rejected without affecting the summary.

The following limits apply to popular services reviewed on 26/12/2026.

| Industry | Evidence and decision |
| --- | --- |
| Banking | [CommBank Open Banking](https://docs.commbank.com.au/open-banking/status-and-outages/get-status/) provides API status only. It needs a separate adapter and rights review. It cannot establish app, NetBank or card status. |
| Telecommunications | The [Telstra Outage API](https://www.telstra.com.au/business-enterprise/products/mobility-solutions/messaging-and-apis/outage-api) is an enterprise product. Access and reuse have not been confirmed. [Dodo](https://systemstatus.dodo.com/) and [Vodafone](https://www.vodafone.com.au/network/status) publish web checkers. No approved machine feed was established. |
| Health and government | Tyro covers Medicare Easyclaim. MediRecords covers its Medicare claiming and My Health Record connections. These do not establish [Medicare account](https://www.servicesaustralia.gov.au/medicare) status. [ASIC](https://www.asic.gov.au/) publishes notices. No approved current ASIC status feed was found. |
| Technology | Pinch reports its MYOB integration, Sentrian its Microsoft Office 365 connection, Lightning IP its Cloudflare DNS and Discord its Cloudflare dependency. Each remains a component under its reporting service. [MYOB](https://status.myob.com/) did not provide the expected summary at the Statuspage path. [Cloudflare](https://www.cloudflarestatus.com/) did not pass the current parser. Independent feeds need separate approval. |
| Oil and mining | [Woodside maintenance](https://www.woodside.com/what-we-do/working-openly/facility-maintenance-information), [BHP updates](https://www.bhp.com/news/media-centre/releases/2021/05/olympic-dam-production-update) and [Rio Tinto results](https://www.riotinto.com/news/releases/2026/rio-tinto-releases-first-quarter-2026-production-results) cannot establish current availability. No approved live feed with explicit facility states was identified. |

Brand artwork uses local path data from [Simple Icons 16.0.0](https://github.com/simple-icons/simple-icons/tree/16.0.0/icons) for Shopify, Wise, Cloudflare, GitHub, Dropbox, Discord, Jira, Xero and MYOB. See its [licence and trademark disclaimer](https://github.com/simple-icons/simple-icons/blob/16.0.0/DISCLAIMER.md). Names and marks identify their owners. Other entries use local marks or initials. No remote image or executable SVG is loaded.

## Validation results

The directory has 32 product dashboards across seven industries. Three ATO dashboards cover business users, tax agents and super funds separately. None represents every ATO service or myGov. Global reports, including those from Australian-founded companies, can reflect problems overseas. They never contribute to national counts or state mentions. Australian services can include international routes. A component outage does not establish an outage throughout Australia.

A private one-off worker run on 19/12/2026 fetched both documented resources for each of the 24 configured page identities. All 48 requests succeeded through the restricted transport. PostgreSQL and the read-only API returned 385 leaf components, 62 current or scheduled notices and 452 resolved reports in the history window. Counts are a validation sample, not a claim about current availability. ABRS online and Shopify had no qualifying resolved reports in this sample. The worker excluded seven reversed intervals from the histories of Xero (2), GitHub (2), Lightspeed (2) and Dropbox (1). It kept valid records and did not infer a replacement time.

Review the terms for the exact publisher, host and data when adding or changing a feed. For example, the [ABR copyright page](https://www.abr.gov.au/general-information/copyright) covers use of its website material. The approval recorded above comes from the operator’s confirmation. Neither a reachable endpoint nor an API reference is treated as permission to publish or retain data. The [ATO’s guide to the agents dashboard](https://www.ato.gov.au/Tax-professionals/Digital-services/In-detail/Using-the-Online-services-for-agents-dashboard/) illustrates the product-specific scope.

## Excluded candidates

The following 37 former manual checkers are research references only. They have no entries in the public directory, search, statistics or service routes. A future integration needs a documented machine-readable current report, permission for automated use and republication, a defined product and region, freshness and an explicit status. A reachable page, missing alert or historical CSV cannot establish service health.

On 20/12/2026 we rechecked the Telstra and Optus registers linked above. Telstra describes restored outages. Optus offers a CSV export of registered events and distinguishes current network checks. CommBank's service page provided planned maintenance information without an explicit overall state. Translink requires matching its realtime data to the corresponding schedules. A separate route-level mapping is required before an alert can be attributed to a service. None was enabled.

| Category | Official destinations |
| --- | --- |
| Telecommunications and Internet | [Aussie Broadband](https://www.aussiebroadband.com.au/network/outages/), [nbn](https://www.nbnco.com.au/support/network-status), [Optus](https://www.optus.com.au/living-network/service-status), [Telstra](https://www.telstra.com.au/outages), [TPG](https://www.tpg.com.au/network-status), [Vodafone](https://www.vodafone.com.au/network/status) |
| Banking and Payments | [Afterpay](https://status.afterpay.com/australia), [CommBank](https://www.commbank.com.au/support/service-updates.html), [NAB](https://www.nab.com.au/help-support/service-disruption), [Westpac EFTPOS](https://www.westpac.com.au/business-banking/merchant-status/), [Zeller](https://www.myzeller.com/au/status) |
| Public Transport | [Adelaide Metro](https://www.adelaidemetro.com.au/routes-and-schedules/disruptions) (SA), [Translink](https://translink.com.au/service-updates) (QLD), [Transperth](https://www.transperth.wa.gov.au/Service-Updates) (WA), [Transport for NSW](https://transportnsw.info/alerts) (NSW), [Transport Victoria](https://transport.vic.gov.au/disruptions/disruptions-information) (VIC) |
| Supermarkets and Retail | [Australia Post](https://auspost.com.au/disruptions-and-updates/domestic-service-updates), [eBay Australia](https://www.ebay.com.au/sts) |
| Electricity and Utilities | [Ausgrid](https://www.ausgrid.com.au/outages-list) (NSW), [AusNet](https://www.ausnetservices.com.au/en/Outages) (VIC), [CitiPower and Powercor](https://www.citipower.com.au/outages/live-outage-map) (VIC), [Energex](https://www.energex.com.au/outages/outage-finder/outage-finder-map) (QLD), [Ergon Energy](https://www.ergon.com.au/network/outages/outage-finder/outage-finder-map) (QLD), [Essential Energy](https://www.essentialenergy.com.au/outages-and-faults/power-outages) (NSW), [Evoenergy](https://www.evoenergy.com.au/Outages) (ACT), [Power and Water](https://www.powerwater.com.au/outages-beta) (NT), [SA Power Networks](https://www.sapowernetworks.com.au/outages/) (SA), [TasNetworks](https://www.tasnetworks.com.au/outages) (TAS), [United Energy](https://www.unitedenergy.com.au/outage-map/) (VIC), [Western Power](https://www.westernpower.com.au/outages) (WA) |
| Airlines and Travel | [Qantas](https://www.qantas.com/en-au/travel-information/flight-status), [Virgin Australia](https://www.virginaustralia.com/au/en/flight-status/) |
| Online Services | [Atlassian Confluence](https://confluence.status.atlassian.com/), [Linktree](https://status.linktr.ee/), [MYOB](https://status.myob.com/) |
| Entertainment | [Netflix](https://help.netflix.com/en/is-netflix-down), [PlayStation](https://status.playstation.com/en-au) |

The Confluence incident feed exceeded the worker's size limit in the earlier review. The general Optus network is outside the business messaging scope of Optus SMS Suite.

## Polling and mapping

The eight banking and payment feeds default to 180 seconds with 600-second validity. Other feeds default to 300 seconds with 900-second validity. Each active adapter checks recent incident history hourly. The operator can adjust each POLL_ variable from 120 seconds through half its validity window. These are local policies. An unchanged provider publication timestamp can be legitimate. We require a recent HTTPS response date and limit its reported cache age, independently of the publisher's last content change. Every provider uses an independent, identity-bound instance of the same Statuspage parser.

Partial and major outages map to Service Outage. Explicit degraded performance follows, then current maintenance. All leaf components must explicitly report operational, with no open incident and a clear aggregate indicator, for Operational. Unrecognised or conflicting positive signals result in Unknown. No automatic resolution on disappearance. An explicit resolution in history is required. Invalid current responses cannot refresh evidence. Out-of-window records are skipped. In-window resolved records with reversed times are skipped and counted in a sanitised history_interval_rejected log. The batch fails if these are the only eligible records. Invalid page identity, duplicate incident IDs or invalid schema fail the whole batch. No current adapter extracts restoration forecasts, suggested alternatives or exact outage intervals from unstructured prose.

## Country codes

Country paths follow [ISO 3166-1 alpha-2](https://www.iso.org/iso-3166-country-codes.html), cross-checked against the [UN Statistics Division country and area table](https://unstats.un.org/unsd/methodology/m49/overview/). The list includes TW. XK is a separate extension for Kosovo as used by [Eurostat](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Tutorial%3ACountry_codes_and_protocol_order). Names come from the browser’s English region names. The country code selects a view only. A global report does not establish a local outage. Review changes to the list alongside the route tests.

## Geography

The bundled index contains 18,559 postcode, place and state entries from [GeoNames AU.zip](https://download.geonames.org/export/zip/), downloaded 19/12/2026 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coordinates and administrative detail were removed. The main Australian state and territory boundaries are projected and simplified from the [Natural Earth 1:50m admin-1 dataset](https://www.naturalearthdata.com/about/terms-of-use/) in the public domain. Outer territories and fine islands have limited coverage.

To refresh, save AU.zip and the corresponding Natural Earth ne_50m_admin_1_states_provinces.geojson as .local/AU.zip and .local/states.json respectively. Run `python scripts/geography.py` and `pnpm --dir frontend run format` from the root, review the deltas and update attribution dates in the methodology and here.

State abbreviations in Australian notice titles are retained as mentions. The browser also matches state and capital names, and a selected locality can match a notice title. City and postcode selections include wider state evidence. A mention can be ambiguous. The map uses only fresh Australian feeds. Telair data group and component prefixes must agree. Lightning IP’s NSW voice server has a specific label. An active incident can use the state of a linked component. Maintenance must be in progress or verifying. Precedence is outage, degradation, maintenance, uncertainty and then explicit operational status. No evidence is grey. A green region covers only matched regional components.
