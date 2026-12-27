# Release and recovery record

[Project](../README.md) / [QA](qa.md) / [Operations](operations.md)

**27 December 2026 · HOLD.** Candidate tests cover the local website and Mumbai development boundary. No production deployment, public accounts, open categories, invitations or real payments. Keep signed decisions and incident evidence in restricted systems.

## Candidate

| Field | Evidence or owner |
|---|---|
| Release revision, date and environment | 27 December 2026. Local test tree fcebb4ae93b8801b30e8b1734ebb473dff259a78 before documentation updates. The commit adding phase-6-evidence.md identifies the candidate. Freeze a new reviewed commit before any deployment. |
| Technical owner and backup | Founder A proposed for incidents and recovery. Founder B proposed for field operations. No acceptance or backup coverage recorded. |
| Support, safety and finance coverage | Unstaffed. Need a trained duty lead, independent escalation, two finance approvers and relief coverage before the affected flow opens. |
| Domain and business identity | No approved domain, operator, target, sender, TLS, restricted preview or callback allowlist. |
| Hosted project alias, schema version and backup reference | skilleria-dev only, Mumbai Free, 20261226181659. Ephemeral Q6.3 local image destroyed after rehearsal. No durable hosted restore point verified. |
| Legal, eligibility, privacy and provider decisions | dev-1 test controls only. Await signed decisions and partner sandbox evidence under Q5.1 and Q5.3. |
| Open markets, categories and feature switches | Zero. APP_ENV=development only for isolated test users. MAINTENANCE defaults off. Indexing requires production and validated HTTPS SITE_ORIGIN. Real checkout, OTP by phone and external alerts disabled. |
| Full QA result, exceptions and remediation dates | [Candidate evidence](phase-6-evidence.md). Q6.2 local pass. Hold Q6.1 and Q6.3–5 before opening. No launch date or remediation deadline authorized. |
| Recovery time and data loss objectives, actual rehearsal | Founders must set RTO and RPO. Restored snapshot validated in 372 ms. Local maintenance and healthy restart in 4.710 s total. No measurement of hosted loss interval. |
| Approved recurring budget, usage alerts and limits | None approved. New spend ₹0. Development ₹50,000 and marketing ₹3,00,000 ceilings unchanged. No billing alert destination. |
| Founder approval, scope and time | Phase 6 work and main handoff only, 27 December. Separate production, pilot, category, cost and transaction decisions required. |

## Preflight

- [ ] Confirm all six flows in staging with real storage and test integrations. Verify public copy, language QA, footer links, contacts, grievance response, support hours, terms acceptance and category limits.
- [ ] Carry out a least-privilege review for database, storage, auth, private routes, admin tools, file access and service credentials. Confirm staff MFA, session revocation and emergency access ownership.
- [ ] Verify domain, certificate, redirect rules, transactional email authentication, provider destinations and environment separation. Remove preview indexing, test users and placeholder inventory from the release.
- [ ] Set thresholds for error spikes, failed login delivery, uncovered shifts, payment mismatch, slow queues, sensitive data issues and spending. Send a test alert to the approved operator in the test environment.
- [ ] Record a backup of database, storage objects and configuration. Restore to an isolated environment. Verify a private object, access denials, user journeys, key counts and ledger reconciliation.
- [x] Local fallback verified. Use the maintenance response and same-schema recovery procedure below. Rehearse again on the final host before opening.

## Containment and restoration

1. Assign a lead. Stop intake for the affected category. For a broad outage enable MAINTENANCE=1 on all instances and restart through the approved host. Verify 503, Retry-After 300 and no-store on /, /billing and /api/v1/opportunities. /api/health only proves the process is running.
2. The website switch cannot revoke existing Supabase sessions or direct API access. Contain permissions separately using the [database runbook](supabase.md), stop affected provider jobs and preserve pending requests. In the local money drill, revoking both commerce entry points blocked billing, reviews and case intake together. Arrange an independent staffed safety route before using broad containment in production.
3. Keep the current database intact. Start an isolated target with restricted network access, separate secrets and no external deliveries. Restore database and private objects to the same checkpoint. Compare history before replaying **only missing** reviewed migrations. Validate object checksums and entitlement, cross-account denials, session invalidation, accounts, orders, notices, audit counts and independent statements. Record checkpoint age, elapsed time and writes needing reconciliation.
4. Restore service with a compatible approved binary or a forward repair. The previous development revision 31b5c32 used the same five migrations. Never roll back by dropping tables. Verify callbacks, account isolation, readiness and the staffed channel under restricted traffic. Clear maintenance only after incident review and authorization. Monitor the first cohort and revert to containment on any mismatch.

## Category readiness

| Guwahati category | Decision | Evidence still required beyond shared preflight |
|---|---|---|
| Gig | Closed | Verified seats, replacement coverage, safe travel and direct wage escalation |
| Part-time | Closed | Local schedule and cycle review, cancellation coverage and supply |
| Full-time | Closed | Employer checks, approved offer terms and hiring support |
| Skilled contract | Closed | Credential authority, prohibited tasks, safety supervision and renewal rules |
| Local service | Closed | Vetted providers, address handling, visit coverage, cancellation and settlement approval |
| Freelance | Closed | Ownership, dispute remedies, versions, settlement and refund approval |

The development board and the public catalog are separate. Before activation implement reviewed environment-specific membership, publication and category controls at the database boundary, bounded queries, delivery and recovery monitoring. Never switch the public host to development mode. Never count development fixtures as inventory.

## Controlled deployment

1. Confirm applicable authorization and target. Freeze the release revision. Apply reviewed compatible migrations through the release process. Confirm grants and schema history.
2. Deploy with traffic limited. Run safe public browse, auth, profile, listing visibility, permitted cleanup, role isolation and support smoke checks. Verify provider health without unauthorized live charges.
3. Open approved Guwahati categories gradually. Record actual release time, observed metrics and any excluded flow. Do not use public traffic as the first integration test.
4. Confirm payment paths separately from listings. A partner approval delay leaves the relevant capability blocked. Explain availability on the site. Keep the release status accurate.

## Incident procedure

If data crosses accounts, a serious safety report arrives, money differs or core writes fail, assign an incident lead. Restrict the affected feature immediately under the approved response plan. Preserve minimal evidence, contain access, notify authorized owners and track affected outcomes. Stop automated financial retries until provider state is reconciled.

Roll back the app to a compatible revision or activate maintenance mode. Prefer a tested forward database correction where rollback would discard new writes. Restore only into an isolated target first. Reconcile changes, verify access and get authorization before switching data targets. Reopen gradually after regression and owner review. Record timeline, cause and prevention.

## Follow-through

Start the clock at the first authorized opening in IST. Both founders own scheduling and must confirm named operators before opening. No opening has occurred. These reviews have no observed result or fixed calendar date yet.

| Review | Owner task | Result |
|---|---|---|
| First 24 hours | Technical lead checks errors, authentication, support queues and settlement exceptions | Pending |
| Day 7 | Operations lead reviews fill, no-shows, contact safety, complaints and local inventory | Pending |
| Day 30 | Both founders compare repeat demand, contribution and spending against [pilot measures](pilot.md) | Pending |
| Around month 6 | Review phone usage, native-only needs, interface compatibility, new budget and team capacity | Pending |

## Sign-off language

Record each separately — **engineering verified**, **deployed**, **accepting public users**, **accepting live payments**, **open categories**, **next review**. A production deployment with closed categories is a limited rollout. Do not describe it as a complete public launch.
