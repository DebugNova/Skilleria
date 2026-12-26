# Release and recovery record

[Project](../README.md) / [QA](qa.md) / [Operations](operations.md)

**Initial state — not deployed.** Fill a dated copy for each candidate. Keep secrets, incident evidence and signed documents in restricted systems. Use sanitized references here.

## Candidate

| Field | Evidence or owner |
|---|---|
| Release revision, date and environment | Pending |
| Technical owner and backup | Unassigned |
| Support, safety and finance coverage | Unassigned |
| Domain and business identity | Pending |
| Hosted project alias, schema version and backup reference | Pending |
| Legal, eligibility, privacy and provider decisions | Pending |
| Open markets, categories and feature switches | None |
| Full QA result, exceptions and remediation dates | Pending |
| Recovery time and data loss objectives, actual rehearsal | Pending |
| Approved recurring budget, usage alerts and limits | Pending |
| Founder approval, scope and time | Pending |

## Preflight

- [ ] Confirm all six flows in staging with real storage and test integrations. Verify public copy, language QA, footer links, contacts, grievance response, support hours, terms acceptance and category limits.
- [ ] Carry out a least-privilege review for database, storage, auth, private routes, admin tools, file access and service credentials. Confirm staff MFA, session revocation and emergency access ownership.
- [ ] Verify domain, certificate, redirect rules, transactional email authentication, provider destinations and environment separation. Remove preview indexing, test users and placeholder inventory from the release.
- [ ] Set thresholds for error spikes, failed login delivery, uncovered shifts, payment mismatch, slow queues, sensitive data issues and spending. Send a test alert to the approved operator in the test environment.
- [ ] Record a backup of database, storage objects and configuration. Restore to an isolated environment. Verify a private object, access denials, user journeys, key counts and ledger reconciliation.
- [ ] Record a previously working app revision or safe maintenance screen, reversible features and database compatibility plan. Rehearse rollback before opening traffic.

## Controlled deployment

1. Confirm applicable authorization and target. Freeze the release revision. Apply reviewed compatible migrations through the release process. Confirm grants and schema history.
2. Deploy with traffic limited. Run safe public browse, auth, profile, listing visibility, permitted cleanup, role isolation and support smoke checks. Verify provider health without unauthorized live charges.
3. Open approved Guwahati categories gradually. Record actual release time, observed metrics and any excluded flow. Do not use public traffic as the first integration test.
4. Confirm payment paths separately from listings. A partner approval delay leaves the relevant capability blocked. Explain availability on the site. Keep the release status accurate.

## Incident procedure

If data crosses accounts, a serious safety report arrives, money differs or core writes fail, assign an incident lead. Restrict the affected feature immediately under the approved response plan. Preserve minimal evidence, contain access, notify authorized owners and track affected outcomes. Stop automated financial retries until provider state is reconciled.

Roll back the app to a compatible revision or activate maintenance mode. Prefer a tested forward database correction where rollback would discard new writes. Restore only into an isolated target first. Reconcile changes, verify access and get authorization before switching data targets. Reopen gradually after regression and owner review. Record timeline, cause and prevention.

## Follow-through

| Review | Owner task | Result |
|---|---|---|
| First 24 hours | Technical lead checks errors, authentication, support queues and settlement exceptions | Pending |
| Day 7 | Operations lead reviews fill, no-shows, contact safety, complaints and local inventory | Pending |
| Day 30 | Both founders compare repeat demand, contribution and spending against [pilot measures](pilot.md) | Pending |
| Around month 6 | Review phone usage, native-only needs, interface compatibility, new budget and team capacity | Pending |

## Sign-off language

Record each separately — **engineering verified**, **deployed**, **accepting public users**, **accepting live payments**, **open categories**, **next review**. A production deployment with closed categories is a limited rollout. Do not describe it as a complete public launch.
