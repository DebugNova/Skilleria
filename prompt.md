# Copyable build prompts

Open the current **skilleria** project folder first. Use one block per conversation. If a phase is interrupted, use **Resume**. The assistant needs access to the latest files for continuity. Do not paste secrets.

## GitHub handoff

The founder authorizes a GitHub push after every completed phase. After tests and documentation updates, inspect the diff, exclude secrets and unrelated files, commit, push to origin/main at https://github.com/DebugNova/Skilleria.git and verify the remote commit and tree. Report the commit link. Never force-push, discard remote work, or report a blocked push as complete. This authorization covers version control only. Deployment, spending and starting the next phase require their own authorization.

## Resume any conversation

```text
Continue the Skilleria website in the existing skilleria folder. Read AGENTS.md, STATUS.md, DECISIONS.md and the active phase and its references. Inspect the actual code, Git changes, tests and available Supabase connection without revealing secrets. Reconcile any mismatch with the recorded status. Resume the first unfinished item, preserve earlier work and finish every unblocked task in that phase. Run the relevant tests, update its checklist and STATUS.md, record changed decisions and leave a concrete next action. Tell me what I can try, what passed and what remains blocked.
```

## Phase 01 · Foundation

[Read the phase plan](phases/01-foundation.md)

```text
Implement Phase 1 of Skilleria in the existing skilleria folder. Read AGENTS.md, STATUS.md, DECISIONS.md, phases/01-foundation.md and its linked references. Inspect the working tree and verify prerequisites before editing. Preserve existing work.

Set up the real web repository without overwriting our planning files. Build the responsive Guwahati homepage, accessible components, localized navigation, URL-backed search, honest empty and error states and the full website route shell. Set up reproducible install, test and production build commands. Inspect Supabase MCP and identify our fresh development target. Provision only the intended authorized development project after checking account, region and costs. Add the first catalog migrations, RLS, generated types, environment example and permission tests. If the connection is absent, finish the independent website and local work, keep the hosted gate open and name the precise missing capability. Show me how to run and view the site on phone and desktop.

Complete the phase checklist and docs/qa.md group Q1 plus affected regressions. Record actual commands, results, remaining risks and the next action in STATUS.md. Update decisions and check off only proven outcomes. Respect the separate ₹50,000 development and ₹3,00,000 marketing limits. No unapproved spending, publication or customer contact. Stop at this phase's handoff.
```

## Phase 02 · Identity and Skill Passport

[Read the phase plan](phases/02-identity.md)

```text
Continue Skilleria in the existing skilleria Git working tree for https://github.com/DebugNova/Skilleria.git on main. Read AGENTS.md, agent.md, README.md, STATUS.md, DECISIONS.md, prompt.md, phases/02-identity.md and its linked docs before changes. Check Git status, compare origin/main and inspect Supabase MCP. Reuse skilleria-dev in Mumbai on Free. Never recreate, reset or reapply catalog migration 20261226064920. Run npm run test:hosted in a network-enabled development environment and resolve any remaining Phase 1 checks first. Keep secrets out of chat and Git.

Implement Phase 2 only. Follow the complete Phase 2 checklist, security rules and ₹0 new-spend limit. Test Q2, shared checks and Q1 regressions. Fix failures, update all progress docs, review the diff, commit and push to origin/main, verify the remote commit and report the link and any remaining blockers. Do not deploy or start Phase 3.
```

## Phase 03 · Work and Careers

[Read the phase plan](phases/03-work.md)

```text
Start Phase 3 only on explicit founder instruction. Use the latest origin/main from https://github.com/DebugNova/Skilleria.git in the skilleria checkout. Inspect changes and compare HEAD, the remote commit and GitHub Actions before editing. Read AGENTS.md, agent.md, README.md, STATUS.md, DECISIONS.md, prompt.md, phases/03-work.md, docs/phase-2-evidence.md and all linked references.

Verify Q1 and Q2 regressions and npm run test:hosted. Confirm skilleria-dev in Mumbai on Free and preserve 20261226064920_catalog and 20261226103909_identity. Never reset, recreate or reapply migrations. Use synthetic data, no paid services and no deployment. Reuse the verified session and current team membership checks. Do not grant posting permission from the role switcher. First demonstrate a verified owner posting a valid gig and a signed-in worker applying without a CV.

Implement Find Work, Hire Talent and Careers for gig, part-time, full-time and skilled contracts. Build posting, search, applications, messaging, interviews, offers, schedule conflicts, urgent staffing, attendance, replacements, direct wage confirmation, employer tools and proof of completed work. Show the last-seat race with independent sessions and the salaried hiring path. Verify all four journeys persist after refresh. Keep worker applications free.

Complete the phase checklist and docs/qa.md group Q3 plus affected regressions. Record actual commands, results, remaining risks and the next action in STATUS.md. Update decisions and check off only proven outcomes. Respect the separate ₹50,000 development and ₹3,00,000 marketing limits. No unapproved spending, publication or customer contact. After completion review the diff, commit, push to origin/main, verify the remote commit, tree and Actions result and prepare a Phase 4 handoff. Do not start Phase 4.
```

## Phase 04 · Services and Freelance

[Read the phase plan](phases/04-services-freelance.md)

```text
Start Phase 4 only on explicit founder instruction. Use the Git checkout under OneDrive/Documents/ChatGPT/skilleria, compare local main with origin/main at https://github.com/DebugNova/Skilleria.git and verify the latest push workflow. Read docs/phase-3-evidence.md, agent.md, README.md and docs/supabase.md. Confirm skilleria-dev in Mumbai on Free. Preserve migrations 20261226064920, 20261226103909 and 20261226115602. Never replay or reset hosted history. Run npm run test:hosted and Q1–Q3 before extending the verified session, participant checks, INR, India time and schedule conflict rules. Use synthetic data and ₹0 new spend. No deployment, live booking, real contact or paid integration.

Implement Phase 4 of Skilleria in the existing skilleria folder. Read AGENTS.md, STATUS.md, DECISIONS.md, phases/04-services-freelance.md and its linked references. Inspect the working tree and verify prerequisites before editing. Preserve existing work.

Build local service discovery, protected requests, provider availability, quote comparison, booking, rescheduling, completion and rebooking. Build remote briefs, competing proposals, versioned contracts, milestones, revision and dispute journeys. Finish private threads, attachments, notifications and staff views. Demonstrate one booking conflict and one disputed deliverable. Protect addresses and file versions. Prepare payment boundaries without simulating live payment success.

Complete the phase checklist and docs/qa.md group Q4 plus affected regressions. Record actual commands, results, remaining risks and the next action in STATUS.md. Update decisions and check off only proven outcomes. Respect the separate ₹50,000 development and ₹3,00,000 marketing limits. No unapproved spending, publication or customer contact. After tests and docs, commit and push to origin/main and verify the remote commit, tree and Actions. Stop before Phase 5.
```

## Phase 05 · Commerce, trust and support

[Read the phase plan](phases/05-payments-trust.md)

```text
The founders authorized Phase 5, the push to main and synthetic pricing. They explicitly left partner checks open. Read docs/phase-5-evidence.md and STATUS.md first. The development work below is implemented. Preserve migration 20261226181659 alongside the previous four. Never replay it. Resume only the open Q5.1 and Q5.3 partner work when a provider and terms are approved. No live keys or money.

Original implementation brief follows. Use the main checkout under OneDrive/Documents/ChatGPT/skilleria. Confirm origin/main, inspect the latest push workflow and read docs/phase-4-evidence.md. Check skilleria-dev in Mumbai on Free and preserve 20261226064920, 20261226103909, 20261226115602 and 20261226173326. Do not replay or reset hosted history. Rerun npm run test:hosted and npm run check. Preserve separate approval, dispute and payment states. Use synthetic inputs only and no unapproved partner activation. After completing the phase, verify the GitHub push, commit, tree and workflow under D07.

Implement Phase 5 of Skilleria in the existing skilleria folder. Read AGENTS.md, STATUS.md, DECISIONS.md, phases/05-payments-trust.md and its linked references. Inspect the working tree and verify prerequisites before editing. Preserve existing work.

Implement approved employer plans, entitlements, transparent pricing and provider-backed transactions in sandbox mode. Add idempotent webhooks, refunds, transfer tracking, reconciliation, reviews, reporting, appeals, moderation, audit logs and support operations. Test duplicate and delayed events, a failed payout and a disputed wage. Reconcile the test balances. Do not handle live money. If partner approval is missing, complete independent work and state exactly which provider checks remain open.

Complete the phase checklist and docs/qa.md group Q5 plus affected regressions. Record actual commands, results, remaining risks and the next action in STATUS.md. Update decisions and check off only proven outcomes. Respect the separate ₹50,000 development and ₹3,00,000 marketing limits. No unapproved spending, publication or customer contact. Stop at this phase's handoff.
```

## Phase 06 · Production and handoff

[Read the phase plan](phases/06-release.md)

```text
Wait for explicit founder authorization. Check STATUS.md and docs/phase-5-evidence.md, verify origin/main, the push workflow and all five development migrations ending with 20261226181659. Preserve hosted history. Confirm whether Q5.1 and Q5.3 have partner evidence. Keep unverified checkout disabled and never report a completed launch without the release gates.

Implement Phase 6 of Skilleria in the existing skilleria folder. Read AGENTS.md, STATUS.md, DECISIONS.md, phases/06-release.md and its linked references. Inspect the working tree and verify prerequisites before editing. Preserve existing work.

Audit the entire website against the 15-page blueprint coverage, run all acceptance groups, fix defects, verify mobile layouts, language, accessibility, privacy, performance, SEO, analytics, support, backup restoration and rollback. Complete the release record. Within approved scope, deploy to the verified production target and perform live smoke checks. If access or approval is missing, prepare a release candidate and report the precise blockers. Distinguish code readiness, public rollout, open categories and real payments. Deliver operating instructions and the app handoff without starting a native app.

Complete the phase checklist and docs/qa.md group Q6 plus affected regressions. Record actual commands, results, remaining risks and the next action in STATUS.md. Update decisions and check off only proven outcomes. Respect the separate ₹50,000 development and ₹3,00,000 marketing limits. No unapproved spending, publication or customer contact. Stop at this phase's handoff.
```

## Connect or resume Supabase

```text
Read AGENTS.md, STATUS.md and docs/supabase.md in the Skilleria project. Inspect available Supabase MCP capabilities, organization and project scope. Match the intended fresh development project against the recorded alias and migration history. Avoid duplicate resources and never reset an existing hosted database. Follow the runbook to finish allowed setup, apply reviewed development migrations once, verify types and permissions and update STATUS.md. If access is missing, identify the exact connection or project selection needed. Never request secret keys in chat.
```

## Audit a phase without changing files

```text
Read the Skilleria plan and current status. Review the active phase against its exit gate, docs/product.md and docs/qa.md. Inspect implementation and run safe non-destructive checks. Return findings ordered by impact with affected paths, reproduction steps, expected versus observed results and missing evidence. Distinguish failures from checks you could not run. Do not edit files, provision resources, deploy or contact users.
```
