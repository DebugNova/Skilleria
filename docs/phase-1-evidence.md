# Phase 1 verification · 26 December 2026

Codex ran the acceptance checks on Windows using Node 24.17.0 and npm 11.13.0. Local implementation revision 7635fd9 follows the original 21 planning files at f2b7242. Documentation was finalized after validation. See [installation](development.md), [API](openapi.yaml) and [phase plan](../phases/01-foundation.md).

## Q1.1 · Clean checkout passed

A fresh detached Git worktree at the implementation revision started without build output, dependencies or environment files. The normal local clone helper failed on Windows process isolation, so Git checked out the same revision using worktree add. The clean tree installed 370 packages using `npm ci --offline --no-audit --no-fund` from the npm cache. `npm run check` passed and left the checkout clean. The test worktree was then removed.

| Command | Observed result |
|---|---|
| npm run lint | No errors or warnings |
| npm run typecheck | Strict compilation and hosted/local row and RPC argument type parity passed |
| npm test | 5 tests covering input limits, safe projection, pagination, INR, time, route policy and language keys |
| npm run test:db | Two clean replays against independent disposable PostgreSQL instances, one per limited role |
| npm run build | Production build passed with Next.js 16.5.3 |
| npm run test:integration | 5 tests passed for local, preview, production, bundle checks and a synthetic Supabase HTTP transport |
| npm run test:browser | Chromium 160.0.8195.19 and WebKit 27.2 passed |

## Q1.2 · Website passed

A guest can search Guwahati, choose a locality, change category, reload, go back and clear filters. English, Assamese and Hindi fit at widths 320, 360, 390, 768, 1024 and 1440 CSS pixels. Core flows ran at 390 and 1440 in both engines. Checks included dialog keyboard focus and Escape, menu, language persistence, skip link, reduced motion, error retry, missing route and 200% equivalent reflow at 720 CSS pixels with scale factor 2. Chromium ran automated axe checks on the home and error states plus offline/reconnect. WebKit used explicit skip-link focus because its default Tab order skips links.

The HTTP suite covers private and preview noindex, public canonical URLs, cache headers, health, invalid and repeated filters, read-only API and a missing catalog. A test-only transport exercises the Supabase JS client with a synthetic populated response and a 503. It verifies escaped titles, removal of private fields and upstream error redaction. Production pages have no test listings. Browser and server checks cover anonymous public behavior. No account writes exist in this phase.

## Q1.3 · Hosted and local database passed

Supabase MCP found one authorized organization and no projects. The founder approved only the ₹0 Mumbai target. The project was healthy, with no public tables or migration history before applying catalog once. The assigned migration 20261226064920 matches the checked-in SQL and the single hosted history entry. Supabase generated the public types, and the local generator independently inspected the replayed schema.

- Five public tables have row-level security. One published market, five Guwahati localities, six public categories, six disabled settings and zero live entries remained after testing.
- Hosted anonymous search returned the five localities and empty items. Independent anon and authenticated transactions both rejected an insert and hid a synthetic unpublished market. The tests rolled back. [SQL test](../supabase/tests/hosted-rollback.sql) is for the authorized development catalog only. Run separately for each role.
- Local disposable tests additionally denied insert, update, delete and truncate on all five tables for each role. They checked draft, hidden locality, disabled category, cursor and market visibility. Closing the database removes every fixture.
- Security and health advisors returned no findings. Four unused index notices are informational on a new catalog. Review query plans with representative activity.

## Follow-up

- The direct hosted HTTP smoke check was blocked by DNS in the Windows shell. Run `npm run test:hosted` from a connected development checkout before identity work. Do not infer end-to-end hosted HTTP success from the database or transport tests.
- Physical Android Chrome, iPhone Safari, Firefox, manual assistive technology, native-language review, field performance and dependency advisory review remain prelaunch tasks. The offline installation reported ESLint 9 as deprecated. Check a supported compatible upgrade before release.
- No payment, storage, membership, email, OTP or production integration was enabled. Those tests belong to later phases.
