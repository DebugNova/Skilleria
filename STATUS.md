# Skilleria project status

**26 December 2026 · Phase 2 verified in development · Phase 3 pending founder instruction**

Open [development instructions](docs/development.md) for desktop, phone and test commands. Use the Git checkout of [DebugNova/Skilleria](https://github.com/DebugNova/Skilleria) on main. The old Desktop planning folder lacks the implementation. Keep one working copy.

**Resume here** — Phase 2 is complete for synthetic development. Read [Q2 evidence](docs/phase-2-evidence.md), [decisions](DECISIONS.md) and the [Phase 3 handoff](prompt.md#phase-03--work-and-careers). Wait for explicit founder instruction before starting Phase 3. No release, real registration, paid provider or external email is authorized.

| Phase | State | Evidence or requirement |
|---|---|---|
| [01](phases/01-foundation.md) | Verified | [Q1](docs/qa.md) and [test record](docs/phase-1-evidence.md) |
| [02](phases/02-identity.md) | Verified | [Q2 development results and limits](docs/phase-2-evidence.md) |
| [03](phases/03-work.md) | Pending | Four hiring journeys and race tests |
| [04](phases/04-services-freelance.md) | Pending | Bookings, proposals and delivery tests |
| [05](phases/05-payments-trust.md) | Pending | Sandbox payments, disputes and reconciliation |
| [06](phases/06-release.md) | Pending | Production evidence and founder sign-off |

Use Pending / Ready / In progress / Blocked / Verified. Keep a partially blocked phase In progress. Require its full checklist and acceptance suite before marking Verified.

## Environment register

| Environment | Target | Last applied migration | Last verified |
|---|---|---|---|
| Local | Disposable PGlite PostgreSQL | 20261226103909 | 26 December 2026 |
| Hosted development | skilleria-dev, Mumbai, Free | 20261226103909 | 26 December 2026 via MCP and HTTPS |
| Preview | No deployment | None | Never |
| Production | No deployment | None | Never |

## Evidence log

**26 December 2026 · Phase 2 · Codex** — Started from c8e2dd0 on origin/main. Verified hosted HTTP before implementation. Added src/features/identity, src/domain/identity.ts, responsive routes, UI, translations, private storage, Supabase migration 20261226103909_identity, regenerated hosted types and extended tests and CI. Catalog 20261226064920 preserved. Passed npm ci, npm run check, npm run test:hosted and hosted Q2 exercises. [Detailed evidence](docs/phase-2-evidence.md) records the CLI 401, test inbox method, isolated cleanup and informational advisor findings. No standing staff, sample companies or synthetic accounts remain. No spend or deployment. Both budgets are unchanged.

**Try it** — Use [development setup](docs/development.md#try-phase-2) to access /join, /dashboard, /passport, /business and /settings. Test only with authorized synthetic accounts. Public sender delivery, legal approval, devices and accessibility review remain release work.

**26 December 2026 · Phase 1 · Codex** — Added the public website, Guwahati catalog, translations, migration, generated types, tests and CI definition. The original plan is preserved in the local baseline. The clean checkout of local code revision 7635fd9 passed `npm run check`. See [execution details](docs/phase-1-evidence.md). GitHub initialization used the connected GitHub account because terminal DNS was unavailable. Local and GitHub commit IDs can differ even for identical trees. For a new machine use a fresh clone of main. Preserve local edits, compare trees and avoid force pushes.

No real listings, customer accounts, external outreach, checkout or production launch. No costs committed. Remaining ceilings are ₹50,000 for development and ₹3,00,000 for marketing. D01, D04, D07, P01 and P02 are recorded in [decisions](DECISIONS.md).
