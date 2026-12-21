---
name: verify-outacheck
description: Verify outacheck after frontend, backend, catalogue or infrastructure changes, including the static export, read-only API, accessibility and local release checks.
---

# Verify outacheck locally

Use README.md for the current commands. Run uv in backend/ and pinned pnpm in frontend/. Run Compose and scripts/smoke.py from the repository root. Preserve the shared catalogue and keep test observations out of the static export.

- For backend changes, use a disposable SQLite database for Alembic upgrade, check, downgrade and re-upgrade. Never run a downgrade on an existing user database.
- Build the frontend before Playwright. The preview needs the export and its matching script hashes. Inspect the desktop and narrow screenshots in frontend/test-results/ in light and dark themes. Check keyboard navigation, footer destinations, search, empty filters and source attribution.
- Exercise disabled, unavailable and expired checks. Confirm that fresh explicit evidence is required for Operational and no external checker is offered as a result. Verify the distinction between global services and national counts. Check /au, other country paths, /global and the country selector. Exercise redirects with simulated country headers on loopback.
- For a local stack check, inspect the existing Compose state. Use loopback, no enabled sources and isolated test storage where needed. Preserve existing volumes and secrets. Check the migration, smoke script and generated CSP. Stop only resources started for the check.

Record checks, skips and limitations in TASKS.md. Keep deployment separate from local verification.
