# Phase 05 · Payments, subscriptions, reviews and support

[Project](../README.md) / [Status](../STATUS.md) / [Build prompts](../prompt.md)

**Founder outcome** — Make every rupee traceable, make disputes actionable and let staff operate the platform safely.

Requires Phase 4. Review [payments and operations](../docs/operations.md), [contracts](../docs/contracts.md), [budget](../docs/pilot.md) and [Supabase](../docs/supabase.md).

## Implementation checklist

### 1. Commercial rules

- [ ] Agree who charges whom and for what. Configure versioned INR prices, charge basis, tax treatment, limits, trials and refund rules. Explain the full amount before confirmation. Keep basic worker access free.
- [ ] Implement employer plans, listing allowances, team limits, invoices, renewal, grace, cancellation and expiry. Label paid placements. Add switches for approved success fees, optional tools, service fees and freelance fees. Avoid unapproved stacking.
- [ ] Implement provider-backed order creation in test mode. Check actor and immutable server totals, create an idempotency key, authenticate webhooks, persist event IDs and use transactional updates. Never rely on the browser redirect to grant access.
- [ ] Support eligible payouts through the chosen provider, pending and failed transfers, reversals, partial and full refunds, chargebacks, reconciliation and receipts. No in-house wallet. Only offer funded milestones if the provider contract actually supports them.

### 2. Trust and resolution

- [ ] Enable verified, interaction-specific two-way reviews, one per eligible author per outcome. Provide moderation, replies, appeals, rating breakdowns and removal history. Exclude unverified work and promotional influence.
- [ ] Build case creation, evidence attachment, assignment, severity, timeline, response deadlines, authorized remedy, appeal and closure. Cover unpaid wages, unsafe work, abuse, refund disputes and harassment. Preserve an audit history.
- [ ] Expand the staff console to users, organizations, categories, listings, payment exceptions, disputes, support and analytics. Require staff role separation, recorded reasons and additional approval for sensitive refunds or suspensions.
- [ ] Complete support pages and communication templates in each supported language. Verify private data is absent from alerts and analytics. Add delivery retries and unsubscribe controls.

### 3. Demonstrate it

Replay one successful payment event three times and deliver an older failure afterward. Show one valid charge and entitlement. Refund part of a booking, reconcile provider and ledger totals, fail a payout, resolve the exception and appeal a review. Show how staff handle a worker reporting nonpayment.

## Exit gate

- [ ] Pass group **Q5** and the shared checks in the [acceptance suite](../docs/qa.md). Rerun earlier tests affected by these changes.
- [ ] Sandbox traces balance to the paise. No duplicate entitlement, payment or refund. The dispute owner can reconstruct the story. A missing payment partner blocks provider-dependent checks. Live keys and real transfers are outside this phase.
- [ ] Update [STATUS.md](../STATUS.md) with evidence and [DECISIONS.md](../DECISIONS.md) with any change. Report remaining risks.

Next after verification — [Phase 06](06-release.md).
