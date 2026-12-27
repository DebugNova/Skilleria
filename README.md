# Skilleria · Website delivery plan

**Guwahati, Assam · Two founders · Six phases · Web first**

A person should be able to take a shift, prove what they did and use that experience to get their next job. A business should know who has actually accepted. A customer should know what a service will cost before agreeing. Use those three outcomes to judge every release.

**Phase 6 release candidate · public launch on hold.** [Try the candidate](docs/development.md#try-phase-6), review [test evidence](docs/phase-6-evidence.md), [launch decisions](docs/release.md) and the [app handoff](docs/app-handoff.md). Phase 5 still uses synthetic pricing. See [STATUS](STATUS.md), [API contract](docs/openapi.yaml) and [prompts](prompt.md). Use the skilleria checkout on main.

Run `npm ci`, `npm run build` and `npm run preview:local` for the disposable catalog demo. For Find Work, Hire Talent and Careers follow [the connected development walkthrough](docs/development.md#try-phase-3). Read [AGENTS.md](AGENTS.md) before changes.

## How to use this folder

1. Open this entire folder as the project in your coding assistant or editor. Keep the Markdown files when adding the app. In a new conversation, give the assistant access to the same folder or repository.
2. Paste the relevant prompt. For the first build, use Phase 1. For an interrupted build, use **Resume**. [AGENTS.md](AGENTS.md) contains the working rules and [agent.md](agent.md) is the alternate entry point.
3. Review the running website and the evidence in [STATUS.md](STATUS.md) after each phase. Keep one working copy. A ZIP is a snapshot, not a second workspace.
4. Complete the six phases in order. A working checkout in a test environment and a successful live release have separate checks.

## The six releases

| Phase | What the founders can try | Exit evidence |
|---|---|---|
| [01 · Foundation](phases/01-foundation.md) | Open a fast, responsive Guwahati homepage and navigate the website shell | Reproducible build, isolated Supabase development project, clean migration and permission tests |
| [02 · Identity](phases/02-identity.md) | Join once, switch roles, build a Skill Passport and verify a business | Real accounts, recovery, privacy checks, revocable sharing and staff audit |
| [03 · Work and Careers](phases/03-work.md) | Post, fill and confirm shifts, and progress a salaried candidate to a hire | Four job types, distinct workflows, attendance and double-booking tests |
| [04 · Services and Freelance](phases/04-services-freelance.md) | Request quotes, book a local provider, commission a remote project and approve work | Two more categories, private conversations, scheduling and delivery records |
| [05 · Payments and trust](phases/05-payments-trust.md) | Buy a business plan, settle eligible work, review a transaction and resolve a dispute | Provider test evidence, ledger reconciliation, appeals and support drills |
| [06 · Production](phases/06-release.md) | Run a controlled launch on the production domain and monitor real outcomes | Tested restoration, release sign-off, live checks, support ownership and app handoff |

## Reference desk

| Question | Read |
|---|---|
| What is committed, assumed or undecided? | [Decisions](DECISIONS.md) |
| Which part of the blueprint lands where? | [Product scope and traceability](docs/product.md) |
| Which screens, words and device states do we need? | [Website experience](docs/experience.md) |
| How should project code and future app clients fit together? | [Architecture](docs/architecture.md) |
| How do we bring up a clean Supabase project and protect it? | [Supabase runbook](docs/supabase.md) |
| Which records change, who can change them and when? | [Data and workflow contracts](docs/contracts.md) |
| What happens when money, trust or safety breaks down? | [Payments and operations](docs/operations.md) |
| How do we control spending and measure the Guwahati launch? | [Budget and pilot](docs/pilot.md) |
| What must pass before each sign-off? | [Acceptance suite](docs/qa.md) |
| Who can launch, recover and stop a release? | [Release record](docs/release.md) |

## Scope and money

Build one production website covering six work categories and the five destinations in the blueprint. Start customer acquisition in one city. Switch on real categories only with adequate supply, support and approvals. A deliberately closed category must display its availability honestly. Record it separately from engineering completion.

The founders expect government funding and allocated **₹50,000 for development** and **₹3,00,000 for marketing**. Track these separately. No approval letter, cash receipt, eligible expense schedule or recurring operations budget has been recorded here. The plan assumes founder engineering time. These ceilings are not a contractor quote.

The native app is a later decision around month six. Phase 6 supplies tested interfaces and operating evidence for that decision. It does not include shipping native apps.
