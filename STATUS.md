# Skilleria project status

**27 December 2026 · Phase 5 synthetic scope complete · Partner checks open**

Open [development instructions](docs/development.md) for desktop, phone and test commands. Use the Git checkout of [DebugNova/Skilleria](https://github.com/DebugNova/Skilleria) on main. The old Desktop planning folder lacks the implementation. Keep one working copy.

**Resume here** — Read [Q5 evidence](docs/phase-5-evidence.md) and [decisions](DECISIONS.md). The founders chose synthetic pricing. Keep checkout off. Before resuming Q5.1 and Q5.3, obtain a named approved test partner, its sandbox configuration through a secure store and the approved tax, invoice, refund and settlement rules. Verify origin/main, the latest push workflow and all five Mumbai migrations. Run npm run test:hosted and npm run check. Implement the partner adapter and match independent sandbox statements. No Phase 6, release, live money or external contact authorized.

| Phase | State | Evidence or requirement |
|---|---|---|
| [01](phases/01-foundation.md) | Verified | [Q1](docs/qa.md) and [test record](docs/phase-1-evidence.md) |
| [02](phases/02-identity.md) | Verified | [Q2 development results and limits](docs/phase-2-evidence.md) |
| [03](phases/03-work.md) | Verified | [Q3 hiring journeys, permission checks and races](docs/phase-3-evidence.md) |
| [04](phases/04-services-freelance.md) | Verified | [Q4 competing quotes, scheduling, contracts, private files and disputes](docs/phase-4-evidence.md) |
| [05](phases/05-payments-trust.md) | In progress | [Q5 synthetic commerce, reviews, staff approvals and cases](docs/phase-5-evidence.md) passed. Provider portions of Q5.1 and Q5.3 remain open. |
| [06](phases/06-release.md) | Pending | Production evidence and founder sign-off |

Use Pending / Ready / In progress / Blocked / Verified. Keep a partially blocked phase In progress. Require its full checklist and acceptance suite before marking Verified.

## Environment register

| Environment | Target | Last applied migration | Last verified |
|---|---|---|---|
| Local | Disposable PGlite PostgreSQL | 20261226181659 | 27 December 2026 |
| Hosted development | skilleria-dev, Mumbai, Free | 20261226181659 | 27 December 2026 via MCP and HTTPS |
| Preview | No deployment | None | Never |
| Production | No deployment | None | Never |

## Evidence log

**26–27 December 2026 · Phase 5 · Codex** — Started on clean 6cdbd83 and verified its successful GitHub push workflow. Updated src/features/commerce, identity routes and controls, support pages, three-language copy, CSS, src/server/synthetic-events.ts, hosted types, scripts, tests, CI, package scripts, phase checklist, API contracts and docs. Applied 20261226181659_commerce once on the authorized Mumbai Free development project. Passed npm ci --no-audit --no-fund, npm run db:types, npm run check, npm run test:hosted and the manual tests/hosted-commerce.mjs drill. [Evidence](docs/phase-5-evidence.md) records repaired failures, checks skipped and advisor results. Verified cleanup of all four synthetic identities and dependent records. This commit identifies the submission. Check the [push workflow](https://github.com/DebugNova/Skilleria/actions/workflows/check.yml) against main.

**Try Phase 5** — [Billing, Support & reviews and Admin](docs/development.md#try-phase-5) cover test invoices, disputes, review appeals and staff actions. One plan charge survived three replays and a late failure. The ₹1,050 booking exercise returned to zero after a partial refund, failed payout, retry, reversal and final refund. All money traces are synthetic. No paid partner, deployment or new spending. Development and marketing ceilings remain ₹50,000 and ₹3,00,000.

**26 December 2026 · Phase 4 · Codex** — Clean main matched 8d34e14 and the [preceding workflow](https://github.com/DebugNova/Skilleria/actions/runs/51980307149) passed. Updated src/features/commissions, src/domain/commissions.ts, account routes, three languages, styling, generated types, migration, scripts, tests, Windows CI and docs. Applied 20261226173326_commissions once via MCP after confirming all prior history. Passed npm ci --no-audit --no-fund, npm run db:types, npm run check, npm run test:hosted and manual authenticated tests/hosted-commissions.mjs. [Full evidence](docs/phase-4-evidence.md) records repaired failures, skipped device and policy checks and informational advisors including the composite winner foreign key. Confirmed zero remaining synthetic users, staff, sessions and projects. The commit containing this update identifies the submission.

**Try Phase 4** — [Connected development](docs/development.md#try-phase-4) includes /services, /provider and /freelance. Overlapping reservations and duplicate awards failed. A corrected design was accepted, then a second milestone disputed. Payments remain disabled. No deployment, real service, customer contact or new spend. The ₹50,000 development and ₹3,00,000 marketing ceilings are unchanged.

**26 December 2026 · Phase 3 follow-up · Codex** — [8569ba6](https://github.com/DebugNova/Skilleria/commit/8569ba679cf278e27748c8de6699fdd1b424d02b) matched origin/main and tree a843a19. Its [Windows Actions run](https://github.com/DebugNova/Skilleria/actions/runs/51945451226) passed. A populated phone review exposed two presentation defects. Updated src/features/work/index.tsx, src/app/identity.css and tests/work-browser.mjs to separate the hiring destination from the confirmation action and keep white text on teal listing links. The hosted smoke test passed again. No new migration, cost or deployment. See [follow-up evidence](docs/phase-3-evidence.md#populated-screen-review).

**26 December 2026 · Phase 3 · Codex** — Began on clean origin/main 15f8f9a after verifying its successful push workflow. Updated src/features/work, src/domain/work.ts, account routes, discovery, styling, all three languages, scripts, tests, CI, OpenAPI and reference docs. Applied supabase/migrations/20261226115602_work.sql once to the authorized Mumbai Free project. Preserved catalog and identity. Regenerated local and hosted types. Passed npm ci --no-audit --no-fund, npm run db:types, npm run check, npm run test:hosted and manual hosted Q2 and Q3 harnesses. The [test record](docs/phase-3-evidence.md) separates expected denials, repaired failures and deferred device, performance and policy checks. Verified cleanup of all nine test identities, teams, jobs and staff. The commit containing this record identifies the submission. Check [Actions](https://github.com/DebugNova/Skilleria/actions/workflows/check.yml) against origin/main.

**Try Phase 3** — Use [connected development](docs/development.md#try-phase-3) for /work, /hire and /careers. A two-seat gig accepted two of three concurrent requests. After a withdrawal, the reserve accepted a separate offer. Another two workers raced for a single place. One succeeded. A permanent hire used the second offer without issuing shift credit. No pilot data, public activation, external messages, paid providers, release or Phase 4 work. New spend ₹0. Both ceilings unchanged.

**26 December 2026 · Phase 2 · Codex** — Started from c8e2dd0 on origin/main. Verified hosted HTTP before implementation. Added src/features/identity, src/domain/identity.ts, responsive routes, UI, translations, private storage, Supabase migration 20261226103909_identity, regenerated hosted types and extended tests and CI. Catalog 20261226064920 preserved. Passed npm ci, npm run check, npm run test:hosted and hosted Q2 exercises. [Detailed evidence](docs/phase-2-evidence.md) records the CLI 401, test inbox method, isolated cleanup and informational advisor findings. No standing staff, sample companies or synthetic accounts remain. No spend or deployment. Both budgets are unchanged.

**Try it** — Use [development setup](docs/development.md#try-phase-2) to access /join, /dashboard, /passport, /business and /settings. Test only with authorized synthetic accounts. Public sender delivery, legal approval, devices and accessibility review remain release work.

**26 December 2026 · Phase 1 · Codex** — Added the public website, Guwahati catalog, translations, migration, generated types, tests and CI definition. The original plan is preserved in the local baseline. The clean checkout of local code revision 7635fd9 passed `npm run check`. See [execution details](docs/phase-1-evidence.md). GitHub initialization used the connected GitHub account because terminal DNS was unavailable. Local and GitHub commit IDs can differ even for identical trees. For a new machine use a fresh clone of main. Preserve local edits, compare trees and avoid force pushes.

No real listings, customer accounts, external outreach, checkout or production launch. No costs committed. Remaining ceilings are ₹50,000 for development and ₹3,00,000 for marketing. D01, D04, D07, P01 and P02 are recorded in [decisions](DECISIONS.md).
