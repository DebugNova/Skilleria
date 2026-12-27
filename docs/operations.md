# Payments, trust and daily operations

[Project](../README.md) / [Contracts](contracts.md) / [Release](release.md)

These are product safeguards and operating proposals. Treat legal, tax, employment, messaging and payment classifications as open review items. Obtain qualified India-specific advice for the actual business model and launch locations.

## Commercial controls

| Product | Payer and trigger | Control before enabling |
|---|---|---|
| Standard job access | Worker pays ₹0 for search and application | Reject deposit demands. No paid priority for basic access. |
| Listings, promotion, recruiter seats | Employer purchases defined benefit | Disclose term, limits, refund policy, renewal and sponsored placement |
| Employer subscription | Verified organization buys an agreed plan | Versioned features, explicit renewal consent, grace and expiry |
| Successful hire | Employer when agreed hire is confirmed | Define attribution, guarantee period, cancellation and fee interaction first |
| Service booking | Display named payer and fee at quote acceptance | Show visit charge, materials, tax treatment, extras, cancellation and net payout |
| Freelance | Named party per approved milestone arrangement | Require approved payment flow, revision limits, refund and dispute handling |
| Optional tools or extra checks | Opt-in buyer receives defined service | No guaranteed employment, preferential trust or sale of personal data |

**Recommended first price test** — Offer selected businesses either an employer listing or a simple monthly plan. Measure repeat paid use, fulfilment and support time. Do not combine multiple fees until the value and commercial rules are clear. Free access for workers stays intact.

## Money flow

1. Choose a partner that actually supports the intended collection, onboarding, settlement, refund and dispute model. Confirm who holds funds and issues invoices. Disable unsupported routes. Do not promise escrow or hold funds independently.
2. Before confirmation, render price version, base, discounts, fees, tax as approved, total, payout basis, timeline and cancellation rules. Snapshot accepted terms.
3. Create the order on the server. Verify the payment notification against the provider's current instructions. Match environment, order, amount, currency and payer context. Persist the event before acknowledging it. Retry safely.
4. Post balanced entries, record entitlement or payout eligibility exactly once, notify both sides and issue the correct receipt. Human-entered wage confirmations follow a separate path.
5. Reconcile orders, fees, refunds, disputes, payouts and provider statements daily. Investigate unmatched or stale items. Do not automatically repay an unknown transfer. Correct errors with linked entries.

**Test example** — An illustrative ₹1,000 service plus a disclosed ₹50 customer fee gives a ₹1,050 total before any applicable taxes. With no other deductions, ₹1,000 is attributable to the provider and ₹50 to the platform before expenses. A full reversal must restore the balances, with any non-returned provider cost recorded separately. This is a test fixture, not approved pricing or tax treatment.

## Case handling

| Incident | First responder | Immediate action | Evidence before closure |
|---|---|---|---|
| Imminent danger or harassment | Safety lead | Show urgent local help options, support safe exit, restrict contact and escalate immediately | Protected timeline, actions, safe follow-up and owner review |
| Fake listing or deposit demand | Moderator | Hold the listing, stop new applications and assess affected users | Business check, decision and notification record |
| Unpaid wages or attendance mismatch | Support | Collect both accounts and agreed terms, flag disputed status | Evidence, outcome, escalation or outstanding debt status |
| Duplicate charge or payout mismatch | Finance | Pause affected processing, reconcile provider and ledger, require authorized remediation | Provider references and balanced correction |
| Exposed information | Incident lead | Contain access, preserve logs, revoke affected access and seek appropriate notification advice | Scope, remediation, retest and incident review |
| Abusive review | Independent reviewer | Protect reporter, assess eligibility and context, allow appeal | Reason, decision and audit trail |

Publish only support hours and response targets the founders can staff. Before opening each category, assign a named responder, backup and escalation window. Urgent reports must not depend on an unattended inbox. No automated public accusation or irreversible rating penalty from a single unreviewed report.

## Founder operating rhythm

- **Before opening** — Verify businesses, prohibited tasks, applicable credentials, clear pay, support hours, emergency process and cancellation rules. Explain limits of verification. Approve age and eligibility policy.
- **Daily** — Inspect uncovered shifts, expiring offers, late payments, unassigned cases, risky listings, failed messages, duplicate outcomes and provider reconciliation.
- **Weekly** — Review cancellation causes, outcome quality, appeal reversals, access changes, acquisition economics and category availability. Sample closed cases with personal information minimized.
- **Before policy changes** — Version the copy, record approval, translate, collect renewed consent when needed and preserve accepted terms. Document removal, retention and evidence-hold rules.

## Launch review questions

Who is the contracting party in each category? What duties follow from actual control of schedules and pay? Which Assam wage, safety and platform obligations apply? Who handles applicable taxes, invoices and refunds? Which data is necessary, where is it retained and how can a person request correction or deletion? What provider, messaging and grievance arrangements are in force? Record qualified answers and owner sign-off in [release.md](release.md) before enabling affected features.

## Development hiring desk

Review pending jobs and exception metadata under /admin using a designated nonparticipant MFA account. Check duties, category, credential, cancellation terms, wage, travel, location and contact privacy. Return unsafe listings with a reason. For a reported active vacancy, ask the verified team to pause intake or use the authorized business revocation route for a serious incident. A report by itself does not determine fault.

Claim a case before accessing thread evidence. For absence, compare the roster and timing. Restore a mistaken absence and request corrected minutes from both parties or uphold an absence with reasons. For direct wage disputes record the finding, return the declaration to due, request employer confirmation and allow the worker to acknowledge or dispute again. No staff command creates a receipt or moves money. Keep safety coverage, qualified policy review and escalation procedures as launch gates.

## Development service and freelance desk

Only synthetic cleaning and home organising may be reviewed. Check the scope, locality, service window and training claim. Reject prohibited tasks, out-of-scope work and descriptions with private information. The reviewer cannot approve their own listing or brief. Review the /admin exception list for overlapping offers, expired requests, late milestones, absences, reports and disputes. A concern can freeze progress without determining fault. No staff view grants general access to address, photos, attachments or delivery content. Use the support queue to decide reported concerns. Contract progression, settlement and live support require separate checks.

## Development support and finance drills

Start on /admin. Check urgent, overdue and unassigned cases, pending approvals, payment exceptions and listing reviews. These are synthetic workload counts. They are excluded from pilot metrics. The development inbox is unstaffed. The safety link uses India's [emergency response number](https://www.mha.gov.in/index.php/scheme/dial-112-emergency-response-support-system-erss). Never use this test queue for a real emergency.

- Claim only independent cases. Record the reason, check the linked context and attached text, and write a decision suitable for the participant. Keep sensitive notes out of participant-visible decisions. Urgent incidents require a lead. Resolve wage and attendance issues through the hiring desk first. Close in the support desk. Appeals require a different reviewer.
- For reviews, check the specific completed outcome, author and reply. Remove or retain with a reason, preserve the history and allow the participant to appeal. The appeal reviewer may restore the review. Promotions are disabled.
- For suspensions or restorations, one staff member proposes a change on a nonstaff account. A different lead checks the proposal. Suspension revokes sharing and turns off marketing. Restoration does not turn marketing back on.
- For a refund, confirm the order, remaining untransferred amount and reason. Two finance-authorized staff including an independent lead must approve. Keep all amounts in paise. A matched test event is still required. Never repay an uncertain transfer. Review failed or reversed attempts against a fresh statement before a new attempt. Follow up on missing orders and chargebacks separately. No live disbursement, scheduler or statement feed exists.
- Delivery is in-app only. The transactional outbox stores message kinds, with one entry per event and recipient. A failed read can retry on the next verified load. Users control optional notices in Settings. No email or SMS is sent.

Partner onboarding, accepted commercial terms, response coverage, retention, support ownership, external messaging and India-specific policy review remain open.

## Phase 6 watch plan

These are proposed thresholds for a restricted pilot. Before deployment assign a primary, an independent backup, an approved alert route and response coverage. Exercise delivery and acknowledgement with synthetic data. The current in-app alert test cannot verify an unattended or external route.

| Signal | Proposed trigger | First action |
|---|---|---|
| Privacy or safety | Any suspected cross-account access or urgent report | Incident or safety lead contains affected actions immediately. Preserve minimal evidence. Escalate to backup if unacknowledged in five minutes. |
| Money | Any unmatched event, duplicate effect, missing settlement or one-paise difference | Finance lead holds the affected flow and checks statements before retry. |
| Availability | Two consecutive failed readiness probes, or over 1% unexpected errors in five minutes with at least 100 requests | Engineering checks the last release and dependencies. Use maintenance for unsafe writes. |
| Auth and notifications | Two failed test deliveries or oldest pending notice over five minutes | Check the sender and queue. Pause new intake if participants miss critical updates. |
| Inventory | Confirmed seats below demand two hours before start | Field lead checks terms and approved reserves. Never auto-confirm a replacement. |
| Cases | Urgent unassigned at once, ordinary unassigned after one hour or open beyond 24 hours | Notify duty lead, then backup. Restrict intake if coverage lapses. |
| Cost | 75% and 90% of any approved cap, or any unapproved recurring charge | Both founders review usage and stop optional spend. Never transfer between envelopes. |

Log only time, environment, service, route template, status family, latency and opaque correlation ID. Exclude payloads, raw paths, queries, fragments, cookies, authorization, actor IDs, files and provider references. Disable or redact upstream request logs before registration. Test log access and retention with an independent reviewer. Daily, compare the staffed case queue, unfilled work, cancellations, late wages, delivery failures and ledger exceptions with [pilot reports](pilot.md). Keep expected capacity conflicts separate from infrastructure failures. No scheduled monitoring, external pager or production metrics store was activated.
