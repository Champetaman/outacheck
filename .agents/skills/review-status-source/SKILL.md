---
name: review-status-source
description: Evaluate an Australian service or global product for outacheck, add or maintain a machine-readable feed, and verify in-app evidence, scope and expiry.
---

# Review a status source

Read DATA_SOURCES.md and SECURITY.md. Identify the precise product and market, who publishes its status and whether the format provides explicit current states. Record the official reference, permitted automated access, reuse, attribution, retention and update cadence. Keep candidates with missing permissions or inadequate evidence in the research notes. Historical registers, a reachable website, an empty incident list or a postcode lookup cannot establish that a service is healthy.

For a suitable source, pin the identity and endpoint in shared/catalog.json. Review backend/server/config.py, transport.py and adapters.py together. Preserve bounded HTTPS requests, response timestamps and the distinction between history and current evidence. Ignore publisher-supplied links. Map contradictory or expired evidence to Unknown. Update polling settings in .env.example and compose.yaml together. Enable only approved sources.

Use synthetic fixtures under backend/server/tests. Test mismatched identity, invalid shape, duplicates, expiry and failed refreshes. Check the catalogue against the API, frontend search, source guide and generated route. Verify global services stay out of Australian totals and regional results. Follow the README checks and record any unresolved source limits in DATA_SOURCES.md and TASKS.md.
