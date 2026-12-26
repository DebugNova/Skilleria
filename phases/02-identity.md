# Phase 02 · Accounts, business verification and Skill Passport

[Project](../README.md) / [Status](../STATUS.md) / [Build prompts](../prompt.md)

**Founder outcome** — Let the same person find work, offer a service and hire without creating duplicate identities.

Requires Phase 1. Read [contracts](../docs/contracts.md), [experience](../docs/experience.md), [Supabase](../docs/supabase.md) and [operations](../docs/operations.md).

**Verified in synthetic development · 26 December 2026.** See [Q2 results and limits](../docs/phase-2-evidence.md). Phone login and external delivery remain disabled. Legal copy is development-only pending approval. No public registration or release.

## Implementation checklist

### 1. Account lifecycle

- [x] Implement sign-up, email verification, sign-in, recovery, link expiry, sign-out, session revocation and safe return URLs. Support phone OTP with cooldowns, attempt caps and an approved provider. Keep phone login off if unconfigured.
- [x] Record eligibility, terms version, privacy notice and optional communication choices separately. Handle duplicate identities and authenticated contact changes without merging on a matching display name.
- [x] Implement onboarding with save/resume, role switcher and settings. Guests can browse. Workers start with skills, locality and availability. Ask for additional details only when a task needs them.
- [x] Add data export, profile correction, account closure requests and consent withdrawal. Development notice describes retained case and financial records.

**Pending public approval** — Describe retained financial or case records in approved copy. The development draft does not authorize collecting real data.

### 2. Skill Passport and organizations

- [x] Add skills, experience, education, languages, certifications, references, portfolio, resume upload and a printable CV. Separate self-claims from verified evidence. Empty histories have no rating.
- [x] Implement visibility per field, preview as a stranger, expiring and revocable links plus QR codes for the same restricted view. Share links never reveal private files or exact addresses.
- [x] Add business creation, owner and recruiter roles, invitation expiry, membership revocation, authorized contact verification and provider service areas. Prevent removing the sole owner without transfer.
- [x] Add private evidence uploads and scoped reviewer access. Reviewers can request corrections, approve, reject with reasons and revoke expired checks. Explain exactly what each badge means.

### 3. Staff and protection

- [x] Build staff-only verification queue, search, safe detail view, report form, restriction controls and audit log. Enable stronger staff sign-in, prevent self-approval and restrict escalation to designated staff.
- [x] Implement in-app notifications, preferences and an idempotent delivery queue. Use a test inbox. Wire every loading, empty, failure, expired and permission-denied state.
- [x] Deliver role, organization, verification, storage and profile migrations with negative access tests.

### 4. Demonstrate it

One person creates a worker profile without a CV, adds a business, invites a colleague and switches back. A reviewer verifies the business. A stranger sees only the approved shared fields. Revoke the link and membership, then repeat both access attempts.

## Exit gate

- [x] Pass group **Q2** and the shared checks in the [acceptance suite](../docs/qa.md). Rerun earlier tests affected by these changes.
- [x] Persistent profiles, business checks and account recovery work against development. Staff cannot grant themselves rights. Revoked links and memberships lose access. Record any unconfigured optional channel as disabled. No fake verification.
- [x] Update [STATUS.md](../STATUS.md) with evidence and [DECISIONS.md](../DECISIONS.md) with any change. Report remaining risks.

Next after verification — [Phase 03](03-work.md).
