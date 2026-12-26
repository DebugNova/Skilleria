# Phase 04 · Local Services and Freelance

[Project](../README.md) / [Status](../STATUS.md) / [Build prompts](../prompt.md)

**Founder outcome** — Enable household bookings and remote contracts without forcing either through the employment workflow.

Verified in synthetic development on 26 December 2026. See [Q4 evidence](../docs/phase-4-evidence.md). Requires Phase 3. Use [contracts](../docs/contracts.md), [experience](../docs/experience.md), [operations](../docs/operations.md) and [architecture](../docs/architecture.md).

## Implementation checklist

### 1. Local services

- [x] Add provider catalog management, coverage areas, credentials, availability windows, breaks, travel buffers and transparent price basis. Require applicable verification before discovery.
- [x] Add category search, filters, provider comparison, request details, optional protected photos, quotes with expiry, visit fee, scope exclusions and total. Keep precise service address restricted.
- [x] Implement customer acceptance of one quote, conflict-safe reservation, confirmation, reminders, rescheduling by agreement, arrival, agreed extras, completion evidence, cancellation and complaint.
- [x] Add provider calendar, repeat booking with fresh terms, refusal and no-show handling. Do not publish high-risk services without the relevant checks and safety coverage.

### 2. Freelance projects

- [x] Implement client brief, skills, budget, deadline, ownership and confidentiality terms. Allow proposals with portfolio, milestones, revision limits, rate and availability. Preserve competing proposals privately.
- [x] Add shortlist, negotiation history, one accepted proposal per award, versioned contract, milestone plan and due dates. Lock accepted terms and handle change requests explicitly.
- [x] Protect deliverables and versions. Record submitted, revision requested, accepted, cancelled and disputed outcomes. Make payment status distinct from approval. Prevent duplicate awards.
- [x] Implement the contract workspace for client and freelancer with file history, scoped previews, issue reporting and transaction summaries.

### 3. Shared capabilities

- [x] Extend contextual messaging to requests, bookings and contracts. Add pagination, unread state, retry-safe send, attachment checks, consent, block, report and participant removal. Reconnect without losing or duplicating messages.
- [x] Create a server-generated quote summary and a payment interface for Phase 5. Use test events in isolated tests. No real funds, misleading funded labels or checkout promises.
- [x] Add staff views for time conflicts, expired requests, stalled milestones and prohibited tasks. Include work history by category and role.

### 4. Demonstrate it

Book a cleaning appointment using two competing quotes. Reject an overlapping booking and hide the exact address from the unsuccessful provider. Separately commission a two-milestone design project, request a revision, accept the corrected version and open a dispute on the second milestone.

## Exit gate

- [x] Pass group **Q4** and the shared checks in the [acceptance suite](../docs/qa.md). Rerun earlier tests affected by these changes.
- [x] Both sides can finish each non-financial journey. Private files, messages and addresses remain isolated. Concurrent acceptance creates one booking or award. Live paid flow remains off until verified.
- [x] Update [STATUS.md](../STATUS.md) with evidence and [DECISIONS.md](../DECISIONS.md) with any change. Report remaining risks.

Next after verification — [Phase 05](05-payments-trust.md).
