# Impeccable frontend review, 21/12/2026

**Implementation integrity passed.** The directory, service pages and source guide share the same catalogue. Text labels distinguish missing evidence from a healthy service. The national overview and state counts exclude global feeds. The review kept the existing status colours, signal trace, skyline and local search.

The review used the repository’s instruction-only Impeccable audit, optimisation and polish guidance. Status checks, search and comparisons were reviewed in Operate mode. Information pages were reviewed in Read mode. The evidence came from source inspection, Chromium, screenshots, axe and Lighthouse.

## Assessment after changes

| Dimension | Score | Evidence |
| --- | --- | --- |
| Accessibility | 3/4 | Keyboard, touch emulation, focus, status labels and axe passed. Physical assistive technology remains untested. |
| Performance | 3/4 | Layout movement fell on the dashboard and service pages. Mobile JavaScript startup time still varies. |
| Theming | 4/4 | Status, focus and navigation remained legible in both themes. Provider marks retain their own colours. |
| Responsive design | 4/4 | All 350 layouts fit. The wide comparison table scrolls inside its keyboard-accessible region. |
| Implementation integrity | 4/4 | A failed refresh cannot prolong an observation. Service and component labels revert to Unknown together. |
| **Total** | **18/20** | **Excellent** |

This score is a review judgement. The Lighthouse checks use their own strict threshold of 100 for each category on each page.

## Findings

The review identified one P1 issue and five P2 issues. There were no P0 blockers or P3 findings.

| Priority | Location | Impact and action |
| --- | --- | --- |
| P1 | [Source links](frontend/app/globals.css) | Axe flagged a 22 px ABRS link with insufficient spacing under WCAG 2.2 target size. Links now have a minimum height of 44 px on narrow screens and 32 px elsewhere. |
| P2 | [Mobile search](frontend/app/globals.css) | The submit button rule also narrowed postcode suggestions to 40 px. Only the direct submit button receives that width rule. A 320 px touch test selects Melbourne. |
| P2 | [Menu](frontend/components/shell.tsx) | The links came before the menu trigger in keyboard order. Opening it now focuses the first link. Escape returns focus to the trigger. |
| P2 | [Overview and detail pages](frontend/components/dashboard.tsx) | Loading the notice pushed the overview down. Changes in text width moved the refresh control on short service names. A persistent notice and dedicated mobile refresh row keep the controls in place. Late font downloads no longer trigger a font swap. |
| P2 | [Monitor](frontend/components/shell.tsx) | The full monitor refreshed its displayed clock every second. It now schedules updates around expiry and visibility changes, preserves the clock through retries and avoids polling on information pages. |
| P2 | [Page startup](frontend/app/layout.tsx) | Unused route prefetches and script execution competed with initial interaction. The status lists now avoid speculative requests, the shared button does less work and React can hydrate independent sections separately. Verify blocking time on every build. |

## Coverage and limits

Chromium checked the home page, nine sections, 24 service pages and the 404 at 320, 390, 768, 1024 and 1440 CSS pixels in both themes. Representative screenshots were inspected in light and dark modes. Playwright exercised keyboard navigation, emulated taps, reduced motion, loading, empty results, outage and degraded states, failed refreshes, expiry and disabled feeds. The 404 retained its HTTP error status and route back to the home page.

The tests used a local release with feeds disabled. Controlled browser responses exercised populated states. No live provider records went into the export. Physical devices, screen readers, other browser engines and real visitor performance remain unverified. The checks do not establish WCAG conformance.

## Lighthouse

The [reproduction instructions](README.md#lighthouse) cover native Chromium and the pinned Linux browser. Lighthouse 13.9.1 checks Performance, Accessibility, Best Practices, SEO and Agentic Browsing on each of the 34 public routes. The 404 is deliberately outside the sitemap.

**The strict check failed.** In the complete Linux Chromium 161 run, 51 of 68 audits scored 100 in all categories. Each report matched the requested route and device profile. All scores were available. The reports used the default mobile and desktop profiles with no skipped audits.

| Profile | Performance | Accessibility | Best Practices | SEO | Agentic Browsing |
| --- | --- | --- | --- | --- | --- |
| Desktop, 34 pages | 100 | 100 | 100 | 100 | 100 |
| Mobile, 34 pages | 96–100 | 100 | 100 | 100 | 100 |

On mobile, 17 pages scored 100, 15 scored 99, Xero scored 98 and ATO business scored 96. The pages at 99 were Overview, All services, Incident history, Tyro, Azupay, Pinch Payments, Sentrian, ABRS online, ATO tax agents, NowInfinity, Wise, Airwallex, Canva, Dropbox and Shopify.

Mobile Largest Contentful Paint ranged from 0.91 to 0.93 seconds. Cumulative Layout Shift stayed below 0.001 in every report. Total Blocking Time ranged from 46 to 233 ms on mobile and was zero on desktop. In 14 of the 17 mobile misses, Lighthouse attributed the longest task to the same 230 kB uncompressed JavaScript file shared across routes.

A separate repeat on the same release gave the following mobile Performance scores. All other scores were 100. The repeat did not replace the full run.

| Page | Full run | Repeat |
| --- | ---: | ---: |
| Overview | 99 | 92 |
| All services | 99 | 99 |
| Incident history | 99 | 99 |
| ATO business | 96 | 99 |
| Xero | 98 | 100 |

The overview’s Total Blocking Time changed from 108 to 362 ms on repeat. Earlier Windows measurements on an intermediate build also varied and two traces were incomplete. The Linux results above cover the final build. Reports are local, ignored by Git and available until the test output directory is cleared.

## Recommended follow-up

1. Use `$impeccable optimize` to profile the shared startup task on dedicated hardware, comparing script evaluation with hydration and layout work. Keep the 100 threshold and rerun every route after any changes.
2. Use `$impeccable polish` to verify keyboard, touch, expiry and reduced motion on physical devices before release.
