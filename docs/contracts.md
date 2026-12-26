# Data and workflow contracts

[Project](../README.md) / [Supabase](supabase.md) / [Operations](operations.md)

This is a logical design for reviewed migrations. The Phase 1 catalog exists in hosted development. Other groups remain planned. Use stable IDs, explicit foreign keys, timezone-aware timestamps, unique keys and checked state transitions. Store INR as integer paise and currency. Store instants in UTC and recurring rules with their intended local zone.

## Logical records

| Group | Suggested records | Key invariant |
|---|---|---|
| Market | markets, localities, categories, market_categories, feature_settings | A category can be enabled city by city. Public reads exclude drafts. |
| Identity | profiles, private_contacts, role_profiles, consent_events, privacy_settings | A single auth identity owns several roles. Public columns are explicitly selected. |
| Talent | skills, profile_skills, availability_rules, exceptions, work_records, credentials, portfolio_items, share_links | Self claims and verified results remain distinguishable. Store share token digests, scope and expiry. |
| Hiring team | organizations, memberships, invites, verification_cases, evidence_objects | Unique membership per account and organization. Approval and staff roles are privileged. |
| Employment | opportunities, shift_slots, recurring_patterns, salary_terms, contract_terms, applications, interviews, offers, assignments, attendance_events | Type-specific terms, unique active applications and bounded seats. Store version accepted. |
| Services | service_offers, service_areas, requests, quotes, bookings, booking_changes | One accepted quote per request. No inconsistent provider reservations. |
| Freelance | briefs, proposals, agreements, milestones, submissions, revisions | Immutable approved versions. Milestone totals agree with contract. |
| Communications | threads, participants, messages, blocks, notification_preferences, outbox | Membership follows business context. Deduplicate per sender and request. |
| Commerce | plans, price_versions, subscriptions, entitlements, orders, provider_events, journal_entries, refunds, transfers, reconciliation_runs | Unique provider event and business operation. Journal balances per currency and transaction. |
| Trust | reviews, reports, cases, case_events, appeals, restrictions, audit_events | A genuine outcome gates reviews. Sensitive actions record actor and reason. |
| Product data | saved_items, alerts, metric_events, daily_rollups | Analytics omit personal details. Deduplicate events and exclude tests. |

Use explicit relationship tables or validated foreign keys for multiple subjects. Reject dangling references. Separate audit and financial history from editable profiles. Define retention and anonymization with the approved privacy policy.

## Transitions to implement

Each row describes a normal path. Reject invalid jumps and log exceptions. Derive the actor from a verified session or authenticated provider event. Preserve history with timestamp, reason, previous state and request ID.

| Record | Normal path | Exceptions and actor rules |
|---|---|---|
| Business check | draft → submitted → reviewing → approved | Assigned reviewer may request evidence, reject, expire or revoke. Applicant cannot approve. |
| Vacancy | draft → pending review → open → filled → closed | Pause, reject, cancel or expire with reason. Require reacceptance for changed material terms. |
| Application | submitted → shortlisted → interview if needed → offered → accepted → hired | Worker may withdraw or decline. Recruiter may reject. An offer can expire. Acceptance checks availability. |
| Shift | reserved → confirmed → checked in → checked out → hours agreed → complete | Release expired holds. Separate late, cancellation, no-show and disputed hours from final outcomes. |
| Direct wages | due → employer reports paid → worker acknowledges | Worker may dispute. Support resolves evidence. No provider receipt for a declaration. |
| Booking | requested → quoted → accepted → scheduled → in progress → delivered → confirmed | Customer selects one quote. Extras and rescheduling need mutual approval. Allow cancellation or dispute. |
| Project | draft → open → proposal selected → agreed → active → completed | Expire proposals, lock award, allow amendment by both sides, dispute or cancel. |
| Milestone | agreed → in progress → submitted → accepted | Revision returns to work and preserves prior version. Pause disputed amounts. Financial status independent. |
| Payment | created → pending → paid → partly refunded or refunded | Failed attempts get a separate retry. Authenticated events drive state. Chargebacks have their own case. |
| Payout | eligible → queued → processing → settled | Failed or reversed transfer enters reconciliation. Retry only after provider status is known. |
| Case | opened → triaged → assigned → investigated → decided → closed | Escalate urgent cases. A distinct reviewer handles an appeal. |

## Actor and visibility matrix

| Data | Public | Owner or participant | Staff |
|---|---|---|---|
| Open listing | Published safe fields | Authorized team edits permitted states | Moderation with reason |
| Skill Passport | Only opted-in fields | Owner edits claims, accepts evidence sharing | Reviewer verifies scoped claim |
| Applications and offers | None | Applicant and authorized hiring team only | Assigned case or approved support need |
| Address and deliverable | None | Entitled parties within permitted stage | Exceptional scoped access with reason |
| Private messages | None | Active participants only | Assigned report evidence only |
| Verification files | None | Submitter gets permitted access | Assigned reviewer for limited period |
| Financial details | None | Own permitted summaries | Finance permission, separate refund approval |
| Audit log | None | Own appropriate history only | Restricted read, no ordinary client mutation |

## Transactions worth testing twice

1. Lock or conditionally update the final seat, check current terms, reject overlaps, create the assignment and queue confirmation in one transaction. Enforce at the database level. A failed step must not consume the seat.
2. Serialize competing quote acceptances and use protected time ranges that include travel buffers. A failed reschedule preserves the prior booking.
3. Accept a provider event once. Deduplicate business effects even if the same payment arrives under two event IDs. Persist unknown events for review. Never convert an old failure into a reversal of a settled charge without evidence.
4. Issue one work record per verified outcome and participant. Revoked proof invalidates the public claim without rewriting audit history. A review requires completed eligible participation.
5. Revoke membership, stop new file access and refresh affected sessions. Expire outstanding temporary links promptly. For high-risk evidence use a permission-checked download route that can deny access immediately.

## Phase 1 public catalog

The [OpenAPI contract](openapi.yaml) covers process liveness and public inventory. The security-invoker search_catalog function returns allowlisted fields under RLS. Visibility requires a published market, locality, category, enabled market setting and an unexpired published entry. The server projects up to 12 results and uses the last ID as the next cursor. All categories begin closed for posting.
