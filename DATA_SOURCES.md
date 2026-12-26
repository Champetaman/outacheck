# Source review

Feed validation on 19/12/2026. Catalogue policy and selected candidates reviewed again on 20/12/2026. Only published machine endpoints are ingestion candidates. Public access establishes neither unrestricted reuse nor a guaranteed update interval.

On 26/12/2026 the operator confirmed permission for the original 14 Australian feeds, then the ten global feeds and the nine additional candidates reviewed below, covering automated checks, display and retention. Eight of the nine were added. That release had 22 Australian and ten global feeds. On 26/12/2026 the operator confirmed rights for all services under review, including automated checks, public display and retention. The expanded catalogue has 34 Australian and 21 global feeds. Approval is limited to the reviewed product scopes. See the [server instructions](DEPLOYMENT.md#enable-all-approved-feeds) for selection and rollback.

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

The first 32 catalogue sources returned HTTP 200 for /api/v2/summary.json and /api/v2/incidents.json without credentials during their respective reviews. [Atlassian documents the public Status API](https://support.atlassian.com/statuspage/docs/what-are-the-different-apis-under-statuspage/). Updates are publisher-driven. The Statuspage robots policies reviewed restrict crawling of /api/ and /embed/. No crawling or HTML extraction. Keep each publisher’s permission and any limits on polling, display and retention with the operator’s records. Disable a feed if permission is withdrawn.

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

## Review on 27/12/2026

All 23 new summaries and the 18 eligible histories passed one-off worker checks using the pinned hosts and identities. They are public JSON without credentials. Each new feed uses a five-minute poll interval and a 15-minute expiry. Publishers decide when to update. Keep the operator’s confirmation on file, including the scope of the [Data WA permission](https://data.wa.gov.au/copyright). The in-app source guide links to the reporting publisher and original JSON for attribution. The same snapshot and history retention controls apply as for the original feeds.

| Source | Scope | Decision |
| --- | --- | --- |
| [MyOwnTel](https://status.myowntel.net.au/api) | Australian internet services by state and territory | Australian feed, `myowntel` |
| [IX Australia](https://status.ix.asn.au/api) | Australian internet exchanges in seven states and territories | Australian feed, `ix-australia`, current only |
| [Class](https://status.class.com.au/api) | Australian accounting software for super funds and trusts | Australian feed, `class` |
| [PlayFootball](https://status.playfootball.com.au/api) | Football Australia registration platform | Australian feed, `playfootball` |
| [Kaltura Australia](https://status.ap.kaltura.com/api) | Kaltura’s Australian regional video cloud | Australian feed, `kaltura` |
| [Genisys](https://status.genisys.com.au/api) | Australian business services, with some states and territories grouped together | Australian feed, `genisys` |
| [PEXA](https://status.pexa.com.au/api) | Australian property transactions by state and territory | Australian feed, `pexa` |
| [NSW Land Registry Services](https://status.nswlrs.com.au/api) | New South Wales land registry systems | Australian feed, `nsw-lrs` |
| [Data WA](https://status.data.wa.gov.au/api) | Western Australian data and mapping services, including a test environment | Australian feed, `data-wa` |
| [Macquarie University IT](https://macquarieuniversity.statuspage.io/api) | Macquarie University systems in New South Wales | Australian feed, `macquarie` |
| [ATO practitioner lodgement](https://pls.status.ato.gov.au/api) | Australian Taxation Office Practitioner Lodgment Service | Australian feed, `ato-pls` |
| [Xbox network](https://xnotify.xboxlive.com/servicestatusv6/AU/en-AU) | Australian Xbox service categories | Australian feed, `xbox`, current only |
| [Epic Games](https://status.epicgames.com/api) | Global Epic Games products, including Fortnite | Global feed, `epic-games` |
| [NVIDIA GeForce NOW](https://status.geforcenow.com/api) | Global cloud gaming platform, including partner servers | Global feed, `geforce-now` |
| [Twitch](https://status.twitch.com/api) | Global live streaming platform | Global feed, `twitch` |
| [Vimeo OTT](https://vhx.statuspage.io/api) | Vimeo’s global subscription video platform | Global feed, `vimeo-ott` |
| [Triton Digital](https://tritonstatus.statuspage.io/api) | Global digital audio infrastructure | Global feed, `triton` |
| [Atlassian Bitbucket](https://bitbucket.status.atlassian.com/api) | Global Bitbucket cloud services | Global feed, `bitbucket` |
| [Atlassian Trello](https://trello.status.atlassian.com/api) | Global Trello services | Global feed, `trello` |
| [Atlassian Jira Service Management](https://jira-service-management.status.atlassian.com/api) | Global Jira Service Management cloud services | Global feed, `jira-service-management` |
| [Atlassian Confluence](https://confluence.status.atlassian.com/api) | Global Confluence cloud services | Global feed, `confluence`, current only |
| [Granicus](https://status.granicus.com/api) | Global government software used by councils | Global feed, `granicus`, current only |
| [Salesforce AUS84](https://api.status.salesforce.com/v1/instances/AUS84/status) | Salesforce Sales and Service on the AUS84 production instance only | Global feed, `salesforce`, current only |

[Wise](https://status.wise.com/) reported seven operational components with a clear indicator and two unresolved transfer incidents on 26/12/2026 and 27/12/2026. The conflict meant Unknown. Its global report counts once in the combined view and once when filtering for global providers. Australian-only and regional counts exclude it. The new evidence names the number of open incidents. [Xero](https://www.xero.com/au/) and [Class](https://support.class.com.au/hc/en-au/articles/7547919346447-Class-System-Status-Page) appear under Accounting.

The Statuspage v2 adapter handles 21 additions. The trial rejected six reversed Epic Games intervals and one Data WA interval. Confluence’s history exceeded 512 KiB. Granicus and IX Australia histories failed strict label validation. Those three keep their current summaries and notices only. The [Atlassian hub](https://status.atlassian.com/) did not supply an aggregate component list. Jira, Jira Service Management, Confluence, Bitbucket and Trello each have their own identity. Fortnite, Rocket League and Fall Guys use distinct component groups under Epic Games. Granicus reports OpenCities, OpenForms and EngagementHQ ANZ. No individual council website inherits a platform status.

Two current-only services use different formats. The Xbox AU route must return the expected nine core category IDs and two title category IDs, unique scenarios and both recent aggregate timestamps. The explicit state `None` with ID 1 denotes no reported impact. Missing fields fail validation. Unknown combinations or an incident contradicting a clear scenario cannot establish health. Scope is restricted to this endpoint’s categories. The Salesforce feed verifies the active AUS84 production instance, APAC location and Sales and Service product. Only an explicit OK with no unresolved incidents can establish Operational. The instance is shown in the name and is excluded from Australian totals. [Salesforce is retiring the public Core feed on 15/02/2027](https://help.salesforce.com/s/articleView?id=005468840&language=en_US&type=1). The parser rejects later observations. The [replacement](https://developer.salesforce.com/docs/mytrust-api/overview.html) requires authorised tenant access.

[PlayStation’s Australian section](https://status.playstation.com/data/statuses/region/SCEE.json) returned empty alert arrays without an explicit current all-clear. [Sonic](https://status.sonicnet.net.au/) had multiple status pages and the regional Statuspage data was last changed on 21/09/2026. Its current publication channel could not be confirmed. We found no verified explicit service health feed for [7NEWS](https://7news.com.au/), [9News](https://www.9news.com.au/), [ABC News](https://www.abc.net.au/news/) or [10](https://10.com.au/news). [ABC reception faults](https://reception.abc.net.au/faultoutages) cannot establish digital news availability. News articles and programme listings cannot establish delivery health. The Kaltura, Twitch, Vimeo OTT and Triton reports apply only to their named platforms.

## Validation results

The directory has 55 product dashboards across 13 industries. Four ATO dashboards cover business users, tax agents, super funds and practitioner lodgement separately. None represents every ATO service or myGov. Global reports, including those from Australian-founded companies, can reflect problems overseas. They never contribute to national counts or state mentions. Australian services can include international routes. A component outage does not establish an outage throughout Australia.

A private one-off worker run on 19/12/2026 fetched both documented resources for each of the 24 configured page identities. All 48 requests succeeded through the restricted transport. PostgreSQL and the read-only API returned 385 leaf components, 62 current or scheduled notices and 452 resolved reports in the history window. Counts are a validation sample, not a claim about current availability. ABRS online and Shopify had no qualifying resolved reports in this sample. The worker excluded seven reversed intervals from the histories of Xero (2), GitHub (2), Lightspeed (2) and Dropbox (1). It kept valid records and did not infer a replacement time.

Review the terms for the exact publisher, host and data when adding or changing a feed. For example, the [ABR copyright page](https://www.abr.gov.au/general-information/copyright) covers use of its website material. The approval recorded above comes from the operator’s confirmation. Neither a reachable endpoint nor an API reference is treated as permission to publish or retain data. The [ATO’s guide to the agents dashboard](https://www.ato.gov.au/Tax-professionals/Digital-services/In-detail/Using-the-Online-services-for-agents-dashboard/) illustrates the product-specific scope.

## Excluded candidates

The following 36 former manual checkers are research references only. They have no entries in the public directory, search, statistics or service routes. A future integration needs a documented machine-readable current report, permission for automated use and republication, a defined product and region, freshness and an explicit status. A reachable page, missing alert or historical CSV cannot establish service health.

On 20/12/2026 we rechecked the Telstra and Optus registers linked above. Telstra describes restored outages. Optus offers a CSV export of registered events and distinguishes current network checks. CommBank's service page provided planned maintenance information without an explicit overall state. Translink requires matching its realtime data to the corresponding schedules. A separate route-level mapping is required before an alert can be attributed to a service. None was enabled.

| Category | Official destinations |
| --- | --- |
| Telecommunications and Internet | [Aussie Broadband](https://www.aussiebroadband.com.au/network/outages/), [nbn](https://www.nbnco.com.au/support/network-status), [Optus](https://www.optus.com.au/living-network/service-status), [Telstra](https://www.telstra.com.au/outages), [TPG](https://www.tpg.com.au/network-status), [Vodafone](https://www.vodafone.com.au/network/status) |
| Banking and Payments | [Afterpay](https://status.afterpay.com/australia), [CommBank](https://www.commbank.com.au/support/service-updates.html), [NAB](https://www.nab.com.au/help-support/service-disruption), [Westpac EFTPOS](https://www.westpac.com.au/business-banking/merchant-status/), [Zeller](https://www.myzeller.com/au/status) |
| Public Transport | [Adelaide Metro](https://www.adelaidemetro.com.au/routes-and-schedules/disruptions) (SA), [Translink](https://translink.com.au/service-updates) (QLD), [Transperth](https://www.transperth.wa.gov.au/Service-Updates) (WA), [Transport for NSW](https://transportnsw.info/alerts) (NSW), [Transport Victoria](https://transport.vic.gov.au/disruptions/disruptions-information) (VIC) |
| Supermarkets and Retail | [Australia Post](https://auspost.com.au/disruptions-and-updates/domestic-service-updates), [eBay Australia](https://www.ebay.com.au/sts) |
| Electricity and Utilities | [Ausgrid](https://www.ausgrid.com.au/outages-list) (NSW), [AusNet](https://www.ausnetservices.com.au/en/Outages) (VIC), [CitiPower and Powercor](https://www.citipower.com.au/outages/live-outage-map) (VIC), [Energex](https://www.energex.com.au/outages/outage-finder/outage-finder-map) (QLD), [Ergon Energy](https://www.ergon.com.au/network/outages/outage-finder/outage-finder-map) (QLD), [Essential Energy](https://www.essentialenergy.com.au/outages-and-faults/power-outages) (NSW), [Evoenergy](https://www.evoenergy.com.au/Outages) (ACT), [Power and Water](https://www.powerwater.com.au/outages-beta) (NT), [SA Power Networks](https://www.sapowernetworks.com.au/outages/) (SA), [TasNetworks](https://www.tasnetworks.com.au/outages) (TAS), [United Energy](https://www.unitedenergy.com.au/outage-map/) (VIC), [Western Power](https://www.westernpower.com.au/outages) (WA) |
| Airlines and Travel | [Qantas](https://www.qantas.com/en-au/travel-information/flight-status), [Virgin Australia](https://www.virginaustralia.com/au/en/flight-status/) |
| Online Services | [Linktree](https://status.linktr.ee/), [MYOB](https://status.myob.com/) |
| Entertainment | [Netflix](https://help.netflix.com/en/is-netflix-down), [PlayStation](https://status.playstation.com/en-au) |

The general Optus network is outside the business messaging scope of Optus SMS Suite.

## Polling and mapping

The eight banking and payment feeds default to 180 seconds with 600-second validity. Other feeds default to 300 seconds with 900-second validity. The 50 feeds with a reviewed archive check recent incident history hourly. The operator can adjust each POLL_ variable from 120 seconds through half its validity window. These are local policies. An unchanged provider publication timestamp can be legitimate. We require a recent HTTPS response date and limit its reported cache age, independently of the publisher's last content change. The worker validates the identity of every provider, including the two native formats above.

Partial and major outages map to Service Outage. Explicit degraded performance follows, then current maintenance. All leaf components must explicitly report operational, with no open incident and a clear aggregate indicator, for Operational. Unrecognised or conflicting positive signals result in Unknown. No automatic resolution on disappearance. An explicit resolution in history is required. Invalid current responses cannot refresh evidence. Out-of-window records are skipped. In-window resolved records with reversed times are skipped and counted in a sanitised history_interval_rejected log. The batch fails if these are the only eligible records. Invalid page identity, duplicate incident IDs or invalid schema fail the whole batch. No current adapter extracts restoration forecasts, suggested alternatives or exact outage intervals from unstructured prose.

## Country codes

Country paths follow [ISO 3166-1 alpha-2](https://www.iso.org/iso-3166-country-codes.html), cross-checked against the [UN Statistics Division country and area table](https://unstats.un.org/unsd/methodology/m49/overview/). The list includes TW. XK is a separate extension for Kosovo as used by [Eurostat](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Tutorial%3ACountry_codes_and_protocol_order). Names come from the browser’s English region names. The country code selects a view only. A global report does not establish a local outage. Review changes to the list alongside the route tests.

## Geography

The bundled index contains 18,559 postcode, place and state entries from [GeoNames AU.zip](https://download.geonames.org/export/zip/), downloaded 19/12/2026 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coordinates and administrative detail were removed. The main Australian state and territory boundaries are projected and simplified from the [Natural Earth 1:50m admin-1 dataset](https://www.naturalearthdata.com/about/terms-of-use/) in the public domain. Outer territories and fine islands have limited coverage.

To refresh, save AU.zip and the corresponding Natural Earth ne_50m_admin_1_states_provinces.geojson as .local/AU.zip and .local/states.json respectively. Run `python scripts/geography.py` and `pnpm --dir frontend run format` from the root, review the deltas and update attribution dates in the methodology and here.

State abbreviations in Australian notice titles are retained as mentions. The browser also matches state and capital names, and a selected locality can match a notice title. City and postcode selections include wider state evidence. A mention can be ambiguous. The map uses only fresh Australian feeds. Telair and MyOwnTel group and component prefixes must agree. PEXA publishes a workspace and a stamp duty component per jurisdiction. Genisys shares NSW/ACT/NT and VIC/TAS/SA groups, plus QLD separately. IX Australia contributes only the seven explicit peering locations. Intercapital links do not stand for state-wide conditions. Data WA is scoped to WA. NSW Land Registry Services and Macquarie University IT are scoped to NSW. Lightning IP’s NSW voice server has a specific label. An active incident can use the state of a linked component. Maintenance must be in progress or verifying. Precedence is outage, degradation, maintenance, uncertainty and then explicit operational status. No evidence is grey. A green region covers only matched regional components.
