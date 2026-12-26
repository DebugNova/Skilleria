# Data and workflow contracts

[Project](../README.md) / [Supabase](supabase.md) / [Operations](operations.md)

This is a logical design for reviewed migrations. The catalog and Phase 2 identity groups exist in hosted development. Later groups remain planned. Use stable IDs, explicit foreign keys, timezone-aware timestamps, unique keys and checked state transitions. Store INR as integer paise and currency. Store instants in UTC and recurring rules with their intended local zone.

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

## Phase 2 identity contracts

Supabase Auth owns verified email, password and MFA. The only new public database interfaces are POST RPCs [in OpenAPI](openapi.yaml). A public invoker wrapper calls a single restricted implementation under a fixed search path. All 11 identity tables are in an unexposed schema with RLS and no direct client grants. The database derives the actor, verifies a live session and confirmed email and checks the account and current organization on each operation. An active role is a preference, never authority. No realtime subscriptions or cached bearer file URLs exist.

| Command | Input and effect |
|---|---|
| load, export | Empty payload. Load returns the account, applicable invitations, teams, visible document metadata, inbox and authorized staff views. Export projects the actor's own data and permitted document content, omitting reviewer notes, teammate details and token digests. |
| consent, preferences | Eligible adult, terms and privacy version dev-1, then independent marketing, in-app and locale choices. Separate consent events persist. |
| profile, role | Profile strings up to 500 characters, display name up to 80, locality from the catalog. Choose visible non-empty fields explicitly. Worker, recruiter, provider, customer, client or freelancer. Save incomplete records without a CV. |
| share, revoke | Generate 32 random bytes client-side. Send hex secret and 1, 7 or 30 days. Store only a digest, expiry and scope. Revoke by ID. A narrower profile permanently narrows old links. Anonymous preview uses the same allowlist and never joins private documents or contacts. |
| create, invite, cancelInvite, accept, leave, remove, transfer | One owner per team. Bind recruiter invitation to a confirmed email digest for 48 hours. Atomically consume or cancel. Transfer to an active member invalidates previous checks. Removal cancels outstanding invites. |
| resume, evidence, read, discard | Immutable UTF-8 text up to 65,536 bytes each, maximum 50 documents per person. Reject markup, control characters and unsupported formats. Read by opaque ID. Submitter and current owner must match for evidence. Only assigned reviewers can read the current owner's evidence for up to 24 hours while reviewing. Owners may delete their own CV. |
| submit, claim, review | Confirm authority, verified owner email and attached evidence. A nonmember MFA reviewer claims the submission. Decisions require reasons. Changes, rejection, revocation or expiry allow resubmission. Approval lasts 90 days subject to the same owner contact and account status. |
| report, escalate, restrict | Report team ID and reason, capped at five per day. Assigned reviewers can escalate to leads. Only leads can restrict or restore nonstaff accounts. No client staff-grant operation. |
| seen, withdraw, close | Mark delivered notices read. Withdrawal disables optional communications and sharing. Closure requests also disable normal access, cancel invitations and revoke checks and memberships. Preserve case and consent history pending authorized retention processing. |

Mutations take a unique request UUID and expected account version. Team edits also take team and teamVersion. Lock and authorize inside the transaction. Replaying the same committed mutation returns the same empty acknowledgement. Reusing a UUID with changed input fails. File reads use fresh audit request IDs. Fetch load after changes. In-app messages are queued transactionally with a unique event and recipient. The next authorized load marks pending rows delivered atomically. A retry cannot duplicate an inbox entry. No outbound transport or paid worker runs.
