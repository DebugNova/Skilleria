# Data and workflow contracts

[Project](../README.md) / [Supabase](supabase.md) / [Operations](operations.md)

The catalog, identity, employment, service, freelance, trust and synthetic commerce groups exist in hosted development. Payment partner verification remains open. Use stable IDs, explicit foreign keys, timezone-aware timestamps, unique keys and checked state transitions. Store INR as integer paise and currency. Store instants in UTC and recurring rules with their intended local zone.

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
| report, escalate | Report team ID and reason, capped at five per day. Assigned reviewers can escalate to leads. Phase 5 disables the earlier restrict command. Two staff must approve a suspension or restoration through commerce_v1. No client staff-grant operation. |
| seen, withdraw, close | Mark delivered notices read. Withdrawal disables optional communications and sharing. Closure requests also disable normal access, cancel invitations and revoke checks and memberships. Preserve case and consent history pending authorized retention processing. |

Mutations take a unique request UUID and expected account version. Team edits also take team and teamVersion. Lock and authorize inside the transaction. Replaying the same committed mutation returns the same empty acknowledgement. Reusing a UUID with changed input fails. File reads use fresh audit request IDs. Fetch load after changes. In-app messages are queued transactionally with a unique event and recipient. The next authorized load marks pending rows delivered atomically. A retry cannot duplicate an inbox entry. No outbound transport or paid worker runs.

## Phase 3 employment contracts

Use the two [work RPCs](openapi.yaml) on the approved development target. The public board is a separate read model for moderated development listings. The earlier catalog settings remain disabled. Search and application cost ₹0. All nine tables are private with RLS, no client table privileges and a fixed-path dispatcher. A verified identity load checks live session, eligibility, restrictions, closure and designated staff factor. The actor account row serializes that worker's acceptances across jobs. Lock the job before checking seat count, then the team and applicable application. Only an approved current owner or member has employer authority.

Every mutation takes a fresh request UUID. A replay by the same actor with the same body returns the original empty acknowledgement. New input requires a new UUID. Jobs take job and version. Application actions take job, app and application version, including shift events which also take shift. Staff decisions on issues take issue and issue version. A stale operation fails without consuming capacity. Read load after writes. The client uses generic localized errors and never displays raw SQL.

| Action | Preconditions and result |
|---|---|
| draft, duplicate, edit | Draft uses team and complete terms. Duplicate creates a new draft. Edit a draft, rejected or paused listing without active applicants. Review again before opening. |
| submitJob, approve, rejectJob | A nonmember with staff MFA must give a reason. Open vacancies require an active business check, published market and locality, time remaining and spare seats. |
| pause, resumeJob, cancelJob, closeJob | Pause stops intake. Closing or cancelling requires a reason and first resolving accepted assignments. Time and remaining capacity determine expired and filled states. Preserve the original time of first fill. |
| apply | One application per person and listing. No team self-application. Optional cv and proof belong to the applicant. portfolio=yes adds a contact-filtered snapshot. Contract certificate must match a comma-separated Passport claim at application and acceptance. No licensing authority is implied. |
| shortlist, reserve, interview, interviewYes, interviewNo, offer, reject | Interviews use meeting time before the deadline. Only the worker responds. Team rejection requires a reason. Reserve consumes no place. Send a new offer after withdrawal. |
| acceptOffer, decline, hire | Offer history snapshots price, shift times and optional recurring exception. Worker supplies consent=true for agreed terms and the private outcome. The existing agreement stands until a replacement is accepted. Check all occurrences against other agreements, create slots and notify atomically. Hire records a permanent outcome without shifts. |
| withdrawApp, release, remind | Withdrawal or employer cancellation requires a reason and no started attendance. An employer can send an in-app reminder once per hour per application while offered, interviewing or accepted. |
| message, block, reportWork | Only participants can write to an application. Block stops messages. Retain the timeline. Report a listing or application with a private reason. A report never automatically accuses a worker or employer publicly. |
| code, in, out, correct, confirm | Employer shares an eight-digit code in person. Issue from 30 minutes before start, expiring in five minutes or at shift end. Store its digest. Worker checks in once and out. Correct with a reason and 1–1440 minutes. Reset confirmations on any change. Both parties must confirm. |
| noShow, claimIssue, resolve | A team flags absence after start. Independent staff claim an exception before viewing evidence. Record a reason, excuse or uphold absence. An excused worker can correct attendance. Wage resolutions reopen the direct amount as due. |
| paid, acknowledge, dispute | After agreement, employer reports direct payment and worker acknowledges or disputes with a reason. No checkout, charge, platform receipt or ledger entry. |
| discover, addTalent, removeTalent | Opt in with from/to instants. Approved teams can search visible Passport fields and filter by first shift availability. Save a team shortlist. No unsolicited messages. |
| saveSearch, removeSearch, favourite, unfavourite | Up to ten filters. Match title/duties, locality, kind, day, pay unit, experience, remote and shift duration. Updates enabled accounts receive an in-app match when a job opens or reopens. |
| hideProof, showProof | Only owner can change availability. Applications select a single record explicitly. Hiding revokes its display on prior applications. Consent withdrawal disables discovery, searches and proof visibility. |

Use local YYYY-MM-DDTHH:mm strings interpreted in Asia/Kolkata. Time ranges are half open. Amounts are integer INR paise. All editors require title, locality, responsible team, duties, eligibility, experience, remote choice, positive pay, basis, cycle, 1–100 places, cancellation terms, acceptance deadline and first shift start/end within 12 hours.

- Gig adds break minutes, travel, payDate, cutoff and urgency. The deadline can precede the cancellation cutoff. A late withdrawal still releases capacity.
- Part-time adds unique ISO weekday digits, 1–26 weeks and optional skipped occurrence. The first day must match. Weekly hours derive from duration and day count.
- Permanent adds ceiling, workplace, probation and benefits. Monday–Friday from first start. Pay must be monthly and within range.
- Contract adds scope, lastDay, certificate, safety and supervisor. Track daily occurrences through the inclusive end date, at most 181 days.

Complete an assignment after all its shifts have been resolved and at least one worked. Exactly one outcome record may reference the application. The audit event ID ties timeline and outbox writes together. Development metrics count completions and withdrawals/cancellations by listing and minutes to first fill. Keep them out of pilot reporting.

## Phase 4 services and freelance

Use the [RPCs](openapi.yaml) on isolated development only. commission_board_v1 exposes approved service terms and open moderated briefs. commission_v1 checks the confirmed session, eligibility and account status through the identity dispatcher. Staff authority requires the designated factor and MFA. The private tables have no client grants. One person acts for themselves in each project. A recruiter cannot act for a colleague.

Pass cmd and payload. Call load for permitted projects, participant history, approved or pending own services and scoped review queues. Use request UUID on every mutation, version for the locked project or listing, bid and bidVersion for existing offers, step for a milestone. One action commits with audit, fingerprint and applicable outbox events. Reuse the UUID with identical inputs after an uncertain response. A changed retry fails. New bids and chat do not invalidate unrelated offers. STALE requires reloading. DENIED, INVALID, EXPIRED, CONFLICT, OVERLAP, LIMIT and SESSION leave the prior state intact. The separate read cursor and message ID are independent of agreement version.

| Commands | Terms and rules |
|---|---|
| offerService, approveService, pauseService, prohibit | Send private credential plus title, category cleaning or organising, areas, rate, basis, start, end, optional pause and resume, and buffer minutes each way. A separate reviewer must approve with a note. Approval lasts up to 90 days within the window. Pause and replace a listing for different terms. Each listing describes one window. |
| requestQuotes | Choose one to five distinct providers with service id and version. Send title, area, category, scope, start, end and expires in terms. Send address separately, optional photo and consent. Each invited provider has a distinct thread. Only the buyer and selected provider can read the address during reservation, confirmation and arrival. Delivery removes provider access. A repeat creates a fresh request. |
| brief, submitBrief, publishBrief, prohibit | Save title, scope, skills, budget, deadline, ownership, confidentiality and expires. Submit for independent moderation. Staff record reasons. Only approved, unexpired briefs accept proposals. |
| bid, shortlistBid, refuse, award | Seller consents to scope, exclusions and expires. Local quote adds start, end, base, materials and visit. Remote proposal adds a first display label, portfolio, availability, total and plan of 1–8 items with title, due, rate and revision limit from 0–10. Due dates increase after expiry through the deadline. Rates sum to the proposed total within budget. New offers append a version. Buyer accepts the latest exact bid version once. The project points to a single winning bid within that project. Other conversations close. |
| confirmBooking, remind, move, extra, agree, declineChange | Award reserves a buffered slot. The provider confirms. A reminder is in-app. Either side proposes start and end or an amount and reason. The other must consent. Recheck travel, break, availability, job and booking conflicts on approval before replacing the original range. Both service reservation and employment acceptance take the same transaction lock by worker. |
| arrive, absent, deliver, finish, complaint, cancelProject | Arrival opens 30 minutes before start. Absence requires a reason after 15 minutes. Record evidence and obtain customer confirmation. A complaint preserves the issue and stops normal progress. Cancel before arrival or during active project work with a reason. Keep accepted milestones intact. |
| amend, beginStep, submitStep, revise, approveStep, disputeStep | Either party can request a written addendum by agreement while active. It cannot silently rewrite the original price or plan. Freelancer starts and delivers a new immutable version. Client requests a bounded revision with reason or accepts the submission. All accepted completes the project. Either party can dispute outstanding work and freeze progression. |
| post, older, readPosts, block, removeBid, reportTask | Send a note with consent and optional file. Get the latest 20 on load or an earlier page using bid and before. Mark through a message ID in the thread. Either side may block. Buyer may remove before award. Stop contact and attachment access on removal. Preserve agreement history. Report with a reason, limited to five per day. |
| preview | Pass the opaque file ID. Recheck current context each time. Allow plain text up to 65,536 bytes for chat and submissions or up to 320 × 320 raw RGB pixels for photos and previews. No storage URL. Originals and metadata are discarded. |

All monetary inputs are integer INR paise. All wall times use Asia/Kolkata. The database computes service labour + materials + visit and later agreed extras. The customer or client sees the total, zero fee and discount, gross provider basis and payment disabled. No cancellation charge, tax calculation, payout or funding status exists. The browser adapter rejects all payment events. Phase 5 test billing is separate. See [evidence and limits](phase-4-evidence.md).

## Phase 5 commerce and trust

Use [commerce_v1](openapi.yaml) on the development project. Every call checks a confirmed live session, eligibility, closure and restrictions. Staff access requires the assigned factor at AAL2. Pass a UUID request on each mutation. Retry an uncertain write with the same command, ID and exact payload. A changed retry returns CONFLICT. Send the current case version on each case action. Reload after success or STALE. A successful mutation returns an empty object.

| Command | Input and effect |
|---|---|
| load | view=billing selects personal plans, project totals and orders. view=contact selects personal outcomes, ratings, reviews and cases. Default returns both with applicable staff permissions. Only finance can inspect other orders. |
| order | Pass team or project, price=test-1, expected in paise and consent=true. Only the current verified owner or completed project's buyer qualifies. Lock the source, recompute the price, store terms and reject extra price fields. One pending order per team and at most one successful collection per project. A pending order grants no benefit. |
| cancelOrder, cancelPlan | The payer cancels a pending order by id. The owner ends a plan by team at term or ends grace immediately. Renew manually in the final three days or after expiry. A failed or timed-out renewal extends eligibility for up to three days after the prior end. Enforce limits on new membership and listing intake without evicting existing people. |
| rate, reply, challenge | Rate an outcome id once with integer stars 1–5 and note. Eligible pairs are the buyer and winner of a completed project or a worker and current owner who confirmed work on a completed assignment. A salaried hire alone is insufficient. The recipient may reply once. Either participant may challenge the review by id. Removal excludes its stars from the breakdown and preserves the record. |
| report, attach | Report kind wage, unsafe, harassment, abuse, refund or support with note. A refund can reference a participant order id. For an existing ticket send id, version and a plain-text evidence note. Use synthetic text up to 500 characters. No public links or uploads. |
| claim, escalate, decide, remove, retain, closeCase, appeal | Staff must be independent. Claim before viewing private evidence. Urgent cases go to leads. Give reasons for decisions. A review may be removed or retained/restored. Participants can appeal a decision or closure once, excluding the first reviewer. The case history records actor, action, note and time. A case decision never moves money. |
| suspend, restore, refund, approve, decline | Supply target account or purchase id and note, plus positive integer amount in paise for refunds. A different lead approves or declines by proposal id with a reason. Both refund actors need finance assignment and must be independent of the transaction. Approval alone creates no journal entry. |

Employment issues, business reports and project complaints feed the case queue. Handle the original shift issue with work_v1 claimIssue and resolve to apply the attendance or direct wage remedy. The support desk records closure and any appeal. A case decision on a project does not alter a frozen contract or its payment status.

### Private synthetic payment protocol

There is no public webhook, service credential in the app, wallet or funded milestone. The local runner authenticates raw fixture bytes using HMAC-SHA256 with an ephemeral test key. Only the database operator can exercise the private fixture functions. An approved provider must supply its own verification protocol, order API, lifecycle mapping and statement format.

The ingester records the event ID, fingerprint, operation, order, time and result. It matches synthetic mode, INR, payer, seller and amount, locks the order and deduplicates event and operation effects. Unmatched inputs remain exceptions. A delayed failure cannot undo a payment. Each journal row pairs a debit and credit of the same amount in paise between clearing and plan or payable. No update or deletion is exposed to clients. Refunds require the approved proposal ID. A failed or reversed payout is held until a fresh statement matches. A retry uses a new operation ID. Reconciliation compares gross collections, returns, net transfers and clearing against the order and journal. Chargebacks open cases and retain a hold. The adapter does not settle post-payout losses automatically.

## Phase 6 interfaces

[OpenAPI 1.5.0](openapi.yaml) adds website maintenance handling. The [app handoff](app-handoff.md) maps v1 RPCs, deep links, authorization, attachments, retries and session lifecycle. Database contracts remain unchanged. The [reporting contract](pilot.md#weekly-report-input) is offline and accepts only a final projection. There is no public analytics endpoint. Use [release controls](release.md) for availability and containment.
