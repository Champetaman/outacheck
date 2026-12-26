# Implementation checklist

- [x] Inspect workspace and initialise Git
- [x] Validate sources, design architecture and threat model
- [x] Implement persistence, migrations, worker and read API
- [x] Verify official adapters, evidence and expiry
- [x] Build public pages, directory, search and responsive navigation
- [x] Add regional map, history and reliability measures
- [x] Exercise tests, security checks, accessibility and release builds
- [x] Verify deployment configuration and document release limits

## Catalogue expansion

- [x] Inspect publisher documentation and check sources for Australian relevance
- [x] Validate additional JSON integrations, including history and scoping
- [x] Verify geographic separation, directory navigation and the rebuilt stack

## In-app status checks and project structure on 20/12/2026

- [x] Review brechas.es and its repository, adapt the footer and group source references by region and service
- [x] Retire 37 manual checkers and derive directory results and filters from the 24 feeds in shared/catalog.json
- [x] Recheck the Telstra, Optus, CommBank and Translink candidates and record limitations in DATA_SOURCES.md
- [x] Split frontend, backend and shared files, migrate to pinned pnpm and update CI and Docker
- [x] Validate the source review and verification skills, parse project settings and verify both tools on the hosted Context7 endpoint
- [x] Add Caveman and the instruction-only Codex edition of Impeccable to .agents/skills/, check the four skill definitions and link them from README.md
- [x] Run both dependency audits, type checks, unit tests, SQLite migration round trip, PostgreSQL comparison and local smoke checks
- [x] Check all nine browser scenarios, review narrow, desktop and dark views and verify internal links in the export

## Impeccable frontend review on 21/12/2026

- [x] Review the status and search screens in Operate mode and the information pages in Read mode against DESIGN.md.
- [x] Check all 34 public routes and the 404 in Chromium at 320, 390, 768, 1024 and 1440 px in both themes. No page overflow was detected in 350 layouts. Inspect representative screenshots, keyboard focus, emulated touch, loading, unavailable, expired and disabled states.
- [x] Fix the narrow locality suggestions, menu focus and status notice movement. Reduce background navigation requests and schedule expiry against the sampled server clock.
- [x] Check the release build, generated script hashes, database schema, smoke tests, dependency audits, formatting, lint, types, unit tests and Playwright scenarios.
- [x] Add native and containerised Lighthouse checks that require 100 in every category on mobile and desktop for each public route. Record the [Impeccable audit](FRONTEND_AUDIT.md).
- [ ] Verify all Lighthouse scores reach 100 in a full run. The 21/12/2026 Linux check passed 51 of 68 audits. All 34 desktop pages scored 100. The only misses were 17 mobile Performance scores of 96–99. The strict check still fails.

## outacheck and country routing on 21/12/2026

- [x] Update public branding, domain metadata, security contact, package names, images, CI, local skills and documentation. Preserve the existing workspace directory and private local files.
- [x] Route all 249 ISO country and territory codes plus XK. Preserve explicit choices, existing service links and queries. Offer a global fallback and an accessible country selector.
- [x] Keep Australian-only services, map, national counts and locality search in /au. Display the ten global feeds elsewhere. Keep all provider polling disabled for local verification.
- [x] Verify the release build with the local PostgreSQL stack and Caddy. Simulate all 250 country headers, check all explicit country homes and verify 54 canonical pages, internal links and script hashes. Check 100 layout combinations from 320 to 1440 px and inspect representative light and dark screenshots.
- [x] Run both dependency audits, formatting, lint, type checks, 48 Python tests, nine frontend unit tests, SQLite migration round trip, PostgreSQL schema comparison and the local smoke script.
- [x] Pass all 17 Playwright scenarios. Verify that all 426 unused two-letter combinations fall back when supplied as a location and return 404 as explicit paths. Check that the read-only method restriction runs before redirects and proxying.
- [ ] Verify public DNS, Cloudflare IP Geolocation, cache behaviour and real visitor routing after launch approval. Local requests with simulated country headers were tested. Cloudflare IP Geolocation is enabled, and one live root request redirected to /au; multi-country routing and cache behaviour remain unverified. The optional full Lighthouse suite and release image scans were not repeated for this change.

## Footer credit on 22/12/2026

- [x] Link Camilo Oviedo's name to his website, keep About in the project menu and acknowledge AI assistance in the footer, About page and README.
- [x] Check both links on all 54 exported pages. Test clicks on /au, /co and /global/about/ with the external request intercepted locally. Review the footer at 320, 390 and 1440 px in both themes.
- [x] Pass formatting, lint, type checks, both dependency audits, 48 backend tests, nine frontend unit tests, 17 browser scenarios, the release build, PostgreSQL schema comparison and local smoke checks. The optional Lighthouse suite was not repeated.

## Australian feeds, contacts and dependencies on 26/12/2026

- [x] Record the operator’s confirmation for the 14 Australian feeds. Check that the [server setting](DEPLOYMENT.md#enable-the-australian-feeds) matches the Australian catalogue and reaches both the worker and API in Compose. Leave local polling disabled.
- [x] Verify the public site redirects to /au over HTTPS and the API reports ready. All 24 feeds were disabled at the time of the check. No server changes were made.
- [x] Use support@outacheck.com for help and security reports and privacy@outacheck.com for privacy enquiries.
- [x] Refresh the frontend and backend lockfiles and pin pnpm 12.31.0. Both dependency audits passed. Keep @types/node 24.19.5 for Node 24 and TypeScript 6.0.3 because typescript-eslint 8.77.0 requires TypeScript below 6.1.
- [x] Pass formatting, lint, type checks, the SQLite migration round trip, 48 Python tests, nine frontend unit tests and 18 browser scenarios. Run mypy through Python because its Windows launcher failed to resolve the script path.
- [x] Build the frontend and verify the script hashes and two email addresses across 54 exported pages. Review About, Privacy policy and Responsible disclosure at 320 and 1440 px in light and dark themes.
- [x] Build all three Docker images, compare the PostgreSQL schema and pass the local smoke checks. Verify the six contact pages through Caddy and run the documented Compose update with polling disabled. Lighthouse and image scans were not repeated.
- [x] Verify that the public API has fresh observations for the original 14 Australian feeds and reports the ten global feeds as disabled before this release.

## Service directory and Australian coverage on 26/12/2026

- [x] Record operator approval of the ten global feeds and nine Australian candidates. Verify eight new pinned summaries and histories. Keep PayWay under Qvalent after the overlap review. Two reversed historical intervals were skipped. Record limitations for other providers in [the source review](DATA_SOURCES.md#review-on-26122026).
- [x] Support `ENABLED_SOURCES=all` for all 32 feeds. Set the private local environment and confirm Compose passes the value to both services. Verify each catalogue interval in Compose and the offline example.
- [x] Add industry groups, city and scope filters, sorting, locally served marks, integration results and a service selector for state colours. Check the desktop and phone layouts at 1440, 390 and 320 px in light and dark modes.
- [x] Pass both dependency audits, formatting, lint, types, 60 backend tests, 13 frontend unit tests, 20 browser scenarios, the SQLite migration round trip, the static build, all three Docker builds, PostgreSQL schema comparison and local smoke tests with polling off. The optional full Lighthouse suite and image scans were not repeated.

## Status consistency and regional coverage on 27/12/2026

- [x] Reproduce the Wise conflict against the public API and publisher. Keep Unknown for conflicting reports, explain the open incident count and make the reports easy to reach. Show matching counts with Australian and global shares. Keep national and regional views free of global feeds.
- [x] Move Xero into Accounting alongside Class. Record the operator’s confirmation and verify all 23 new summaries and 18 eligible histories through the worker. The [source review](DATA_SOURCES.md#review-on-27122026) covers the current-only feeds, council platforms, Sony, broadcasters and excluded Sonic pages.
- [x] Check all eight state and territory filters, shared provider regions, separate PEXA components, Fortnite search, source links and expiry. Review light and dark layouts at desktop and narrow widths.
- [x] Check mobile results with fresh summaries from nine regional providers, Wise and Epic Games. The sample showed eight services in NSW, four in the NT and five in each other state and territory. Counts can change as reports arrive or expire.
- [x] Build per-page script policies within the existing size cap. Check all 96 canonical pages, internal links, New Zealand aliases and inline scripts through local Caddy. Confirm all 55 configured feed intervals and disabled polling in the isolated stack. Pass SQLite migration round trip, PostgreSQL schema comparison and smoke tests.
- [x] Pass both dependency audits, formatting, lint, type checks, 86 backend tests, 16 frontend unit tests and 23 browser scenarios. The optional Lighthouse suite and image scans were not repeated.
- [ ] Review or remove Salesforce AUS84 before 15/02/2027 when Salesforce retires public Core reporting. No customer credentials are used.
- [ ] After release approval, rebuild on the server, verify 55 summaries and 50 eligible histories and confirm contact links and inbox delivery. No deployment was made.

## Remaining operational checks

- [ ] Confirm each additional publisher’s rights and access before adding it to the catalogue. Recheck existing approvals if terms change.
- [ ] Verify backups, alerting and the release workflow on the intended infrastructure.
- [ ] Review privacy, terms, accessibility and ASVS controls independently
