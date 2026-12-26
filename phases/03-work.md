# Phase 03 · Find Work, Hire Talent and Careers

[Project](../README.md) / [Status](../STATUS.md) / [Build prompts](../prompt.md)

**Founder outcome** — Fill a real shift in a test environment and run a professional hiring process using the same identity.

Requires Phase 2. Read [product](../docs/product.md), [contracts](../docs/contracts.md), [experience](../docs/experience.md) and [operations](../docs/operations.md).

**Verified in development · 26 December 2026.** See [results, test boundaries and exclusions](../docs/phase-3-evidence.md) and [how to try it](../docs/development.md#try-phase-3). No public activation.

## Implementation checklist

### 1. Employer side

- [x] Implement draft, preview, moderation, publication, pause, edit, duplicate, expiry, cancellation and closure. Require active business authorization and a clear reason for rejections. Add employer team access and an applicant pipeline.
- [x] Provide structured editors for gig shifts, recurring part-time work, permanent roles and skilled fixed-term contracts. Enforce type-specific fields on the server. Material changes after acceptance require new agreement.
- [x] Add search of opted-in talent, saved shortlists, interview scheduling, offer versioning, acceptance and outcome recording. Limit contact details to mutually permitted use.
- [x] Support multi-seat urgent shifts with a deadline, availability matching, reserve candidates, reminders, transparent replacement and cancellation rules. Never silently move a worker from reserve to confirmed.

### 2. Worker side

- [x] Deliver locality, schedule, pay basis, category, duration, experience and remote filters. Save searches, favourites and alerts. Explain simple match reasons and remove closed inventory.
- [x] Add accessible detail, provider or business checks, clear terms, application, withdrawal, status timeline, interview response, offer comparison and conflict-aware acceptance.
- [x] Build the Careers view with CV selection, portfolio, approved learning links, saved roles, application history and verifiable work records. A permanent hire cannot count as a completed shift.
- [x] Add the first private application thread and in-app notifications. Block unsolicited contact, permit reporting and preserve relevant evidence after a block.

### 3. Attendance and history

- [x] Implement server-side slot reservation, overlap checks, check-in through a short-lived code, check-out, correction requests, no-show review and dual confirmation of hours. Avoid collecting continuous location.
- [x] Track employer-direct wages as due, reported paid, acknowledged or disputed. Distinguish these records from platform-processed money. Provide staff exception queues before any pilot.
- [x] Issue a single work record for verified outcomes. Feed completion, cancellation and time-to-fill metrics. Test retry and conflicting edits in simultaneous sessions.

### 4. Demonstrate it

A Guwahati caterer needs two servers. Three eligible people accept concurrently. Confirm only two places, invite one backup after a withdrawal and resolve a missed check-out. Then demonstrate interview to accepted offer for a salaried role and a recurring schedule exception.

## Exit gate

- [x] Pass group **Q3** and the shared checks in the [acceptance suite](../docs/qa.md). Rerun earlier tests affected by these changes.
- [x] Four work paths function end to end. Capacity and schedule constraints survive concurrent requests. No staff bypass or cross-business exposure. Direct payment claims cannot create a platform receipt. Public activation waits for Phase 6.
- [x] Update [STATUS.md](../STATUS.md) with evidence and [DECISIONS.md](../DECISIONS.md) with any change. Report remaining risks.

The [populated screen review](../docs/phase-3-evidence.md#populated-screen-review) covers the signed-in heading and mobile link contrast fixes.

Next only on new founder instruction — [Phase 04](04-services-freelance.md).
