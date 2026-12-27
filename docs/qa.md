# Acceptance suite

[Project](../README.md) / [Status](../STATUS.md) / [Release](release.md)

[Phase 1 results](phase-1-evidence.md) cover Q1. [Phase 2 results](phase-2-evidence.md) cover development Q2. [Phase 3 evidence](phase-3-evidence.md) covers the four employment journeys and hosted races. [Phase 4 evidence](phase-4-evidence.md) covers Q4. [Q5 evidence](phase-5-evidence.md) covers the synthetic scope. Provider verification and Q6 remain open.

## Shared checks for all phases

- Record revision, test environment, browser, actor and synthetic data setup. Use two independent sessions for access boundaries. Exercise direct data access with the same limited permissions as the client.
- Establish repeatable scripts in P1 for clean installation, lint, type checks, unit tests, integration tests, database tests, browser tests and production build. Run the relevant set in CI and locally. Record actual commands and results.
- Test at 320, 360, 390, 768, 1024 and 1440 CSS pixels. Include Android Chrome, iPhone Safari and desktop Chromium and Firefox before launch. Record device checks separately from emulation.
- Test keyboard-only navigation, zoom, focus restoration, reduced motion, screen-reader labels, long translated text and error announcements. Aim for [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/).
- For every write, test invalid input, signed-out access, unauthorized role, cross-organization access, expired session, double-submit, stale version and interrupted network. Verify the database after failure.
- Inspect redacted logs, HTML, cache behavior, page previews and bundles for private information. No production data in fixtures. Record any unchecked condition explicitly.

## Q1 · Foundation

- [x] Q1.1 Clean install and production build from a new checkout. Missing configuration yields an actionable safe error. Existing Markdown survives scaffolding.
- [x] Q1.2 Home search, filters, language, refresh, back, empty market, error retry and 404 work on desktop and phone. Public pages have correct indexing behavior.
- [x] Q1.3 Replay migrations on empty local data, compare hosted history, read public categories and deny anonymous writes or hidden market reads.

## Q2 · Identity

- [x] Q2.1 Join, verify, request an expired recovery link, recover correctly and revoke a second session. Check OTP abuse limits if enabled.
- [x] Q2.2 Switch worker and recruiter roles. Remove a recruiter while signed in. Old business links, subscriptions, file paths and update attempts stop working appropriately.
- [x] Q2.3 Preview and revoke a shared Passport. Prove an unrelated account cannot read private contacts or evidence. Test rejected uploads and reviewer self-approval denial.
- [x] Q2.4 Export only the user's permitted records. Exercise closure, retained cases and suppression of future marketing.

## Q3 · Work and Careers

- [x] Q3.1 Run gig, part-time, permanent and skilled contract paths with their required terms. Reject missing pay, conflicting hours and invalid qualifications.
- [x] Q3.2 Send simultaneous accepts for the last place. Exactly one succeeds. A retry adds no extra seat, notification or work record.
- [x] Q3.3 Exercise expiry, replacement, no-show correction, withdrawal, changed terms and disputed wages. Check the timeline from both sides.
- [x] Q3.4 Interview and hire a professional with a versioned offer. Confirm the worker controls which records appear on a future application.

## Q4 · Services and Freelance

- [x] Q4.1 Compare quotes, expire one, accept another and prevent overlapping bookings. Verify the rejected provider cannot see the private address.
- [x] Q4.2 Reschedule, add agreed extras, complete and rebook. Reject unauthorized price changes and preserve the original slot after failed rescheduling.
- [x] Q4.3 Award a project once. Approve one milestone, request a revision on another and dispute delivery. Preserve file versions and deny other bidders access.
- [x] Q4.4 Block and report a participant. Check that attachments, unread counts and reconnect behavior respect membership.

## Q5 · Commerce and trust

The local fixture equivalents for Q5.1 and Q5.3 passed. Only an approved partner sandbox and its independent test statement can close those two checks. Q5.2 covers the synthetic plan. No worker payment is required.

- [ ] Q5.1 Test successful, cancelled, failed, timed-out, mismatched and repeated provider notifications. Reject invalid signatures. Redirect alone grants nothing.
- [x] Q5.2 Exercise subscription renewal, failed renewal, grace, cancellation, entitlement expiry, invoice and a duplicate request. Keep applying free.
- [ ] Q5.3 Test partial and full refunds, failed transfer, recovery, reversal and dispute. Match provider totals, orders, journal and net balances to the paise.
- [x] Q5.4 Reject unrelated and duplicate reviews. Process a complaint, urgent escalation, staff conflict, restricted action and independent appeal. Verify audit evidence.

## Q6 · Production

See [candidate evidence](phase-6-evidence.md) for the local and hosted development portions of each check. Full release remains blocked. Browser emulation and local backup restoration cannot clear the device or live environment gates.

- [ ] Q6.1 Run Q1–Q5 together on a clean preview with synthetic data. Verify translated content, real devices and every navigation path. Check public metadata and private page exclusions.
- [x] Q6.2 Run a controlled load test in development at expected pilot concurrency and higher bursts. Confirm no overselling or lost confirmations. Record latency and error thresholds before the run. Local test envelope of 8 and 24 clients, pending actual field sizing.
- [ ] Q6.3 Rehearse fresh restore including protected files, migration recovery, app rollback, alert delivery and disabling a faulty payment path. Record measured recovery.
- [ ] Q6.4 Execute approved live smoke checks and validate domain, auth, redaction, data isolation and provider configuration. Keep reference IDs private. Verify reporting against a known cohort.
- [ ] Q6.5 Demonstrate a second client using the same versioned contracts. Deliver release sign-off, unresolved risks, operator roster and the app decision date.

Use [Core Web Vitals](https://web.dev/articles/vitals) goals of LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 at the 75th percentile for mobile and desktop. Use lab results for diagnosis before field data exists. Mark field performance unknown until adequate samples exist.

## Evidence format

`Test ID | date | revision | environment | expected | observed | pass/fail/blocked | redacted artifact | owner`

Critical safety, unauthorized access, double bookings, incorrect money movement, missing recovery capability and broken primary journeys block release. For lower-risk defects, record owner, mitigation and target date. Never count a skipped check as a pass.
