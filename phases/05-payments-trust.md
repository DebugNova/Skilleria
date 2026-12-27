# Phase 05 · Payments, subscriptions, reviews and support

[Project](../README.md) / [Status](../STATUS.md) / [Build prompts](../prompt.md)

**Founder outcome** — Make every rupee traceable, make disputes actionable and let staff operate the platform safely.

Requires Phase 4. Review [payments and operations](../docs/operations.md), [contracts](../docs/contracts.md), [budget](../docs/pilot.md) and [Supabase](../docs/supabase.md).

**27 December 2026 · In progress.** The founders chose synthetic pricing and asked to leave partner checks open. [Q5 evidence](../docs/phase-5-evidence.md) separates the tested implementation from the remaining provider gate. No partner activation, deployment or real transfers.

## Implementation checklist

### 1. Commercial rules

- [ ] Obtain approved partner, payer, tax, invoicing and refund decisions for checkout.
- [x] For the synthetic exercise, configure versioned INR prices, charge basis, tax treatment, limits, trials and refund rules. Explain the full amount before confirmation. Keep basic worker access free.
- [x] Implement employer plans, listing allowances, team limits, invoices, renewal, grace, cancellation and expiry. Keep all paid placements off. Require a sponsored label before activation. Add switches for approved success fees, optional tools, service fees and freelance fees. Avoid unapproved stacking.
- [ ] Implement provider-backed order creation and authenticate the chosen partner’s webhook in test mode.
- [x] In the private synthetic runner, check actor and immutable server totals, create an idempotency key, authenticate signed fixture bytes, persist event IDs and use transactional updates. Never rely on the browser redirect to grant access.
- [ ] Verify partner payouts, refunds, settlement statements and receipts in an approved sandbox.
- [x] Exercise synthetic pending and failed transfers, reversals, partial and full refunds, chargebacks, reconciliation and receipts. No in-house wallet. Only offer funded milestones if the provider contract actually supports them.

### 2. Trust and resolution

- [x] Enable verified, interaction-specific two-way reviews, one per eligible author per outcome. Provide moderation, replies, appeals, rating breakdowns and removal history. Exclude unverified work and promotional influence.
- [x] Build case creation, evidence attachment, assignment, severity, timeline, response deadlines, authorized remedy, appeal and closure. Cover unpaid wages, unsafe work, abuse, refund disputes and harassment. Preserve an audit history.
- [x] Expand the staff console to users, organizations, categories, listings, payment exceptions, disputes, support and analytics. Require staff role separation, recorded reasons and additional approval for sensitive refunds or suspensions.
- [x] Complete support pages and communication templates in each supported language. Verify private data is absent from alerts and analytics. Use transactional in-app delivery, retry on verified load and unsubscribe controls.

### 3. Demonstrate it

Replay one successful payment event three times and deliver an older failure afterward. Show one valid charge and entitlement. Refund part of a booking, reconcile provider and ledger totals, fail a payout, resolve the exception and appeal a review. Show how staff handle a worker reporting nonpayment.

## Exit gate

- [ ] Pass group **Q5** and the shared checks in the [acceptance suite](../docs/qa.md). Rerun earlier tests affected by these changes.
- [ ] Sandbox traces balance to the paise. No duplicate entitlement, payment or refund. The dispute owner can reconstruct the story. A missing payment partner blocks provider-dependent checks. Live keys and real transfers are outside this phase.
- [x] Update [STATUS.md](../STATUS.md) with evidence and [DECISIONS.md](../DECISIONS.md) with any change. Report remaining risks.

Next after verification — [Phase 06](06-release.md).
