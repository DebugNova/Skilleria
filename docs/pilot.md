# Guwahati pilot, spending and measurement

[Project](../README.md) / [Decisions](../DECISIONS.md) / [Release](release.md)

## Funds and limits

Founder planning total **₹3,50,000**. Funds are expected from government support. Record sanction, actual receipts, eligible heads, claim deadlines and reimbursement conditions privately before commitments. These are proposed caps, not quotes or spend approvals. Founder engineering time is assumed. Founder salaries, long-term operations, continuing provider fees and liabilities need separate coverage.

| Development envelope | Cap |
|---|---:|
| Domain, hosting and database allowance | ₹8,000 |
| Authentication, email and integration testing | ₹5,000 |
| Accessibility, device and language testing | ₹7,000 |
| Independent engineering and security review | ₹12,000 |
| Professional review of policies and payment flow, if eligible | ₹10,000 |
| Contingency | ₹8,000 |
| **Total** | **₹50,000** |

| Marketing envelope | Cap | Evidence before increasing spend |
|---|---:|---|
| Employer visits and local partnerships | ₹45,000 | Genuine openings and decision-maker access |
| Campus, training and community outreach | ₹40,000 | Available workers near real opportunities |
| Localized creative and content | ₹35,000 | Qualified inquiries in launch languages |
| Paid acquisition experiments | ₹90,000 | Attributable completed outcomes and repeat use |
| Referral experiments | ₹35,000 | Verified organic outcomes and fraud controls |
| Local demonstrations and events | ₹25,000 | Partner commitments and measurable conversion |
| Reserve | ₹30,000 | Approved allocation and demonstrated need |
| **Total** | **₹3,00,000** | |

Start with **₹0 committed here**. As a proposed control, limit the first marketing experiment to ₹15,000 within those caps after funding and authorization. Reassess before increasing. Never move funds between categories without checking grant terms. If funding is delayed, continue interviews, design, local development and synthetic tests. Do not incur unsupported bills.

Maintain a private expense ledger with date, payee, purpose, approved head, commitment, cash paid, reimbursement status, owner and receipt reference. Keep only sanitized totals here. Remaining budget = cap less paid and outstanding commitments, avoiding double counts. Record recurring monthly exposure separately.

## Fieldwork alongside implementation

1. **P1–2** — Interview a proposed 30 employers and 50 workers across a compact Guwahati cluster. Include customers and local providers in a separate sample. Ask about the last real vacancy, lead time, no-shows, travel, wages, payment delays, existing channel and actual cost. Do not collect identity documents for research.
2. **P1–3** — Compare public journeys on Apna, WorkIndia, LinkedIn, Urban Company, Indeed Flex, Instawork, GigSmart and Upwork. Include local contractors, WhatsApp groups, GigHour and KaaamNow. Record date, market, friction, fee evidence and what remains unknown. Never treat an advertised city page as proof of active local inventory.
3. **P3–4** — Seek ten interested employers and a small pool of workers with specific availability. Test real demand against event, hospitality and retail hypotheses. Use consenting participants and synthetic rehearsals until relevant controls are ready.
4. **P5–6** — Test employer willingness to pay. Compare a listing offer with a recurring plan. Measure actual paid repeat use separately from stated interest. Run the live pilot after release authorization.
5. **After launch** — Expand one locality or category at a time. The intended order is Guwahati, Assam, Northeast India, then further Indian markets. No city opens solely because the calendar advanced.

## Measurement contract

Report per market, locality, category, channel and week. Exclude test accounts and deduplicate retries. Publish denominator, sample size and observation dates. Never label a cohort with insufficient follow-up as a failure.

| Metric | Definition |
|---|---|
| Available supply | Distinct eligible people available in a locality and time window |
| Qualified demand | Approved actionable seats or requests with complete terms, excluding duplicates |
| Seat fill | Confirmed seats by start ÷ eligible requested seats due in the period. Report employer cancellations separately. |
| Time to response and fill | Median and 90th percentile from publish to first qualified response and to filled seats. Show unfilled count. |
| Application conversion | Confirmed hires ÷ valid applications in a mature cohort |
| Completion and cancellation | Completed or cancelled bookings ÷ scheduled bookings due. Split by initiating side. |
| No-show | Confirmed workers absent without agreed cancellation ÷ confirmed expected workers |
| On-time pay | Acknowledged payments by due date ÷ completed outcomes with payment due. Show unknowns separately. |
| Repeat use | Employers with another qualified request within 30 days ÷ first-time employers observed for 30 days. Track workers separately. |
| Disputes and refunds | Unique disputed or refunded outcomes ÷ relevant completed or paid outcomes. Track severity and resolution time. |
| Revenue per outcome | Net platform revenue ÷ completed outcomes. Report subscription allocation method. Worker earnings are separate. |
| Contribution | Net platform revenue less variable payment, verification, communication, support, incentives and unrecovered losses |
| Acquisition cost | Attributable channel spend ÷ first-time paying employers. Also track cost per first completed worker outcome. |

## Proposed expansion test

Review at least 150 completed assignments and two mature 30-day cohorts. Initial targets are ≥70% seat fill, ≥40% repeat employers, ≥95% on-time pay and <10% no-shows. Require a staffed support route, no unresolved critical incident, manageable disputes and positive category contribution or a documented correction before expanding. Treat these as hypotheses. For infrequent services or salaried hiring set appropriate windows separately. If results miss, diagnose supply, terms, timing or price before spending more.

## Development counters

Phase 3 shows completed applications, cancellations including withdrawals, and minutes from publication to first full capacity per vacancy. A replacement does not reset the original fill time. Permanent hires are separate from completed shifts. All current exercises are synthetic and excluded from pilot metrics. The development counters do not establish demand or any expansion threshold.

## Weekly report input

The [report compiler](../src/domain/pilot.ts) produces a private terminal dashboard from one authorized aggregate export per market, area, category, acquisition channel and week. Use `node scripts/pilot.mjs` with JSON on standard input, or add `--drill` for a separate test-only run. See [the known cohort](../tests/pilot.test.mjs). No browser tracker, third-party analytics, real export or live reporting job has been enabled.

Supply week as the Monday date YYYY-MM-DD in IST, market guwahati, area and category from the catalog, channel direct, referral, field or paid, and observations. Each observation has four fields. Use a stable, opaque 32-character lowercase hex key scoped to the measurement unit, metric, test boolean and value. Never derive a key from a contact. Duplicate values collapse. Conflicting retries fail. The source must derive cohort membership and eligibility, project only authorized observations and remove identifiers, free text and sensitive fields. Keep keys and small groups private. Never send a raw audit trail.

| Metrics | One key per | Value |
|---|---|---|
| supply, demand, unfilled, employerCancellations | Eligible person per window, qualified seat or request, unfilled seat, employer cancellation | 1 |
| responseMinutes, fillMinutes, resolutionMinutes | Responded request, filled request or resolved case | Nonnegative integer minutes. Show median and nearest-rank p90. |
| filled, hired, completed, buyerCancelled, sellerCancelled, absent | Eligible due seat, mature application, due booking or expected worker under the definitions above | 1 for yes, 0 for no |
| paidOnTime, disputed, refunded | Payment due, completed outcome or paid order | 1 or 0. Report unknowns separately. |
| repeatEmployer, repeatWorker | First eligible person in a cohort with 30 days of follow-up | 1 for a second qualifying event in that window, 0 otherwise |
| mobileAbandoned, slowRetrySucceeded, noticeDelivered | Consented mobile journey without completion in 24h, retry on a slow connection, enabled notice due for delivery | Binary final outcome, with 1 indicating abandonment, retry success or delivery respectively |
| outcomes, newPayingEmployers, firstWorkerOutcomes | Completed outcome, first payer, first worker completion | 1 |
| revenue, costs, acquisitionSpend | Net revenue posting, actual variable cost or attributable spend | Integer paise, including explicit zeros. No estimated plan allocation. Record method before including subscription revenue. |

Pass null for pending or unknown observations. Results show the valid sample n and pending separately. Missing denominators produce null. Averages round to whole paise. Drill and pilot results cannot mix. The operator must verify coverage, data consent, cancellations, allocation, severity and observation window against source records before using results. Never interpret a missing export as zero demand.
