# Skilleria project status

**26 December 2026 · Phase 1 Q1 verified · Phase 2 pending founder instruction**

Open [development instructions](docs/development.md) for desktop, phone and test commands. Use the Git checkout of [DebugNova/Skilleria](https://github.com/DebugNova/Skilleria) on main. The old Desktop planning folder lacks the implementation. Keep one working copy.

**Resume here** — Read [AGENTS.md](AGENTS.md), [DECISIONS.md](DECISIONS.md) and [Phase 2](phases/02-identity.md). Confirm the local tree matches origin/main before editing. With development network access, run `npm run test:hosted` using ignored development configuration before implementing accounts. The restricted Windows shell could not resolve the project host. The hosted database, policy and migration tests passed through Supabase MCP. Do not create another project or reapply the catalog migration.

| Phase | State | Evidence or requirement |
|---|---|---|
| [01](phases/01-foundation.md) | Verified | [Q1](docs/qa.md) and [test record](docs/phase-1-evidence.md) |
| [02](phases/02-identity.md) | Pending | Multi-role authentication, verification and privacy |
| [03](phases/03-work.md) | Pending | Four hiring journeys and race tests |
| [04](phases/04-services-freelance.md) | Pending | Bookings, proposals and delivery tests |
| [05](phases/05-payments-trust.md) | Pending | Sandbox payments, disputes and reconciliation |
| [06](phases/06-release.md) | Pending | Production evidence and founder sign-off |

Use Pending / Ready / In progress / Blocked / Verified. Keep a partially blocked phase In progress. Require its full checklist and acceptance suite before marking Verified.

## Environment register

| Environment | Target | Last applied migration | Last verified |
|---|---|---|---|
| Local | Disposable PGlite PostgreSQL | 20261226064920 | 26 December 2026 |
| Hosted development | skilleria-dev, Mumbai, Free | 20261226064920 | 26 December 2026 via MCP |
| Preview | No deployment | None | Never |
| Production | No deployment | None | Never |

## Evidence log

**26 December 2026 · Phase 1 · Codex** — Added the public website, Guwahati catalog, translations, migration, generated types, tests and CI definition. The original plan is preserved in the local baseline. The clean checkout of local code revision 7635fd9 passed `npm run check`. See [execution details](docs/phase-1-evidence.md). GitHub initialization used the connected GitHub account because terminal DNS was unavailable. Local and GitHub commit IDs can differ even for identical trees. For a new machine use a fresh clone of main. Preserve local edits, compare trees and avoid force pushes.

No real listings, customer accounts, external outreach, checkout or production launch. No costs committed. Remaining ceilings are ₹50,000 for development and ₹3,00,000 for marketing. D01, D04, D07, P01 and P02 are recorded in [decisions](DECISIONS.md).
