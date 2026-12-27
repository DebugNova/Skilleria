# Decision register

## Confirmed by the founders · 26 December 2026

| ID | Decision | Consequence |
|---|---|---|
| D01 | Skilleria is the public brand. Skillarea is the folder. | Use one spelling in UI, metadata and email. |
| D02 | Both founders are 22+ and based in Guwahati. | Pilot locally. Founder age does not establish user eligibility. |
| D03 | Website first, six complete phases. Review a mobile app after roughly six months. | Prepare reusable interfaces now. Defer native clients. |
| D04 | Fresh Supabase backend using MCP. | Check for the intended organization and project before creating anything. No existing database is presumed disposable. |
| D05 | Expected government funding, ₹50,000 development and ₹3,00,000 marketing. | Maintain separate ceilings and records. No assumption of disbursement. |
| D06 | Use the supplied business blueprint as the long-term scope. | All six categories fit in this web plan. Start geographically narrow. |

## Proposed defaults

Change these when evidence or founder guidance warrants it. Record the reason below.

| ID | Proposal | Decide by |
|---|---|---|
| P01 | Next.js App Router, TypeScript, Tailwind, Supabase, one repository, preview hosting on a suitable commercial plan | Before the initial dependency lock |
| P02 | English, Assamese and Hindi. Human review before opening each locale. | Phase 1 for structure, Phase 6 for sign-off |
| P03 | Adults only for initial participation, lower-risk work first, no public home addresses or private ID scans by default | Before onboarding real users |
| P04 | Start field outreach with event, hospitality and retail employers in a compact Guwahati area | Before pilot acquisition |
| P05 | Email verification first with phone OTP once approved and configured. No mandatory social login. | Phase 2 |
| P06 | Employers pay wages directly. Eligible service and freelance transactions use an approved payment partner. Employer-paid tools first. | Before binding terms or money movement |
| P07 | Founder A coordinates product and engineering. Founder B coordinates field operations and trust. | Assign real owners before collecting user data |

## Decisions that require evidence

- **Before creating hosted resources** — Which Supabase organization, existing empty project or new target, region, cost ceiling and account owner? Check the connected tools first.
- **Before public registration** — Which entity operates the site, what support channel is staffed, what user eligibility, data retention and verification policies are approved, and which messaging providers can operate?
- **Before enabling checkout** — Who invoices whom, which amounts are taxable, who handles refunds, which payout model is supported, and what purchase limits and prices have been approved?
- **Before release** — Record actual funding terms, ongoing operating cover, domain control, founder release authority, policy review, category restrictions and recovery targets.
- **At the app review** — Measure return use and mobile friction. Agree which journeys justify native work and what budget exists.

## Changes

Append date, decision ID, owner, evidence, old choice, new choice and affected contracts or tests. Keep prior entries.

### 26 December 2026 · Phase 1

- D01 · Founder. The working folder name changed from Skillarea to skilleria. The original Desktop plan was read-only in the session. Use the Git checkout for all further development.
- D04 · Founder. Use the existing skilleria-dev in Mumbai on Free at zero monthly cost. The initial migration is 20261226064920. No reset or second project.
- D07 · Founder. The founder authorizes a GitHub push after every completed phase. After tests and documentation updates, inspect the diff, exclude secrets and unrelated files, commit, push to origin/main at https://github.com/DebugNova/Skilleria.git and verify the remote commit and tree. Report the commit link. Never force-push, discard remote work, or report a blocked push as complete. This authorization covers version control only. Deployment, spending and starting the next phase require their own authorization.
- P01 · Implementation. Adopted the proposed stack with Node 24.17.0, npm 11.13.0, Next 16.5.3, React 19.3.1, TypeScript 5.9.3, Tailwind 4.3.5 and Supabase JS 2.121.0. PGlite 0.6.4 is disposable local PostgreSQL. Hosting remains undecided.
- P02 · Implementation. English, Assamese and Hindi are ready for human review. No public locale sign-off yet.

### 26 December 2026 · Phase 2

- D04 / D07 · Founder. Reuse skilleria-dev in Mumbai on Free. Commit to main after Q1 and Q2. No reset, paid activation, deployment or Phase 3 implementation.
- P03 · Development assumption. Adults-only self-attestation and version dev-1 test terms and privacy notice. No approval for real registration or legally binding copy. Closure preserves the case and consent record pending retention review.
- P05 · Implementation. Confirmed email, PKCE, optional TOTP and mandatory factor-bound staff MFA. Phone login is disabled because there is no approved provider. The notifications test inbox uses transactional in-app delivery only.
- P08 · Implementation. Restrict private uploads to 64 KiB plain-text CVs and authority letters stored in PostgreSQL. Exclude scans, PDFs and active markup pending a safe review pipeline. Links use URL fragments, one-time invitation digests, 1/7/30-day Passport access and revocation. Reviewer evidence access lasts at most 24 hours. Business contact checks last at most 90 days. These are development defaults for founder review.

### 26 December 2026 · Phase 3

- D04 / D07 · Founder. Complete Phase 3 and its GitHub handoff only. Existing skilleria-dev, Mumbai Free, remains the sole hosted test target. The full checkout is under OneDrive/Documents/ChatGPT/skilleria. The Desktop planning folder remains untouched. No deployment, real listings, external contact, paid services or Phase 4.
- P09 · Implementation default. Moderated synthetic hiring uses work_board_v1 and work_v1 in development only. Existing public catalog activation stays off. A live session and verified team membership determine hiring authority. The role selector confers no permission. In-app reminders are employer initiated. No background scheduler.
- P10 · Implementation default. One application per person per vacancy. Reserve promotion requires a separate offer and acceptance. Amend pay, first shift times or a recurring exception by agreement before attendance. Use bounded daily shifts, weekly cycles and Monday–Friday salaried schedules. Credential matching is self-attested. See [workflow limits](docs/contracts.md#phase-3-employment-contracts).
- P11 · Implementation default. Employers pay workers directly. Dual confirmation creates private work evidence. Salaried hires have a distinct record. Only selected proof or a selected plain-text CV is shared on application. In-app communication stays scoped to the application. Learning links point to existing Help and Safety pages. No external course provider is approved.

### 26 December 2026 · Phase 4

- D04 / D07 · Founder. Complete Phase 4 and the main branch handoff on the existing Mumbai Free development project. No release, live booking, paid service, customer contact or Phase 5.
- P12 · Development default. Separate reviewed listings per provider window, restricted to cleaning and home organising, with up to five distinct providers per request. Travel and break time count against availability. Approval lasts up to 90 days. Address access ends on delivery or earlier loss of entitlement. No high-risk service activation.
- P13 · Development default. One buyer and one winning individual per agreement. A remote plan has one to eight milestones, up to ten revisions each. Addenda require mutual agreement and preserve the original price and plan. Approval never changes payment state. INR totals use integer paise, with zero development fees and no tax determination.
- P14 · Development default. In-app conversations use participant checks, explicit consent and retry IDs. Text is limited to 64 KiB. Images are reduced in-browser to at most 320 × 320 RGB pixels without original metadata. No public file URLs or original-file archive. Retention, translation, content review, paid flows and support policies remain open. See [contracts](docs/contracts.md#phase-4-services-and-freelance).

### 26–27 December 2026 · Phase 5

- D04 / D07 · Founder. Finish Phase 5 and push the tested work to origin/main. Use skilleria-dev on Free. Keep payment partner checks open and use synthetic pricing. No deployment, paid activation, real money or outreach.
- P06 / P15 · Development defaults. Employers continue to pay wages directly. The illustrative test-1 employer plan costs ₹499 per 30 days for 25 open or pending listings and eight seats including the owner. Free limits are ten listings and three seats. No trial, automatic debit or paid placement. Renewal needs fresh consent. Allow three days of grace on failed renewal. Completed service and freelance orders use the agreed total with zero deduction. No tax determination. A pricing, invoicing, tax and refund decision is still required before a partner test.
- P16 · Development defaults. Use participant-only reviews for completed work, text-only case attachments, an immediate urgent queue and a 24-hour ordinary response target for drills. One independent appeal. Suspensions and restorations now require two staff members including a lead. Refund proposals and countersignatures also require explicit finance permission. No staffed response promise. [Contracts](docs/contracts.md#phase-5-commerce-and-trust) and [tests](docs/phase-5-evidence.md) supersede the earlier single-lead restriction path.

### 27 December 2026 · Phase 6

- D04 / D07 · Founder requested Phase 6, tests and push to origin/main. This supersedes the earlier instruction to stop at Phase 5. The prompt authorizes a candidate when release approvals are missing. Keep the existing Mumbai Free development project and five migrations. No paid services, production write, public rollout, real transaction, invitation or native build.
- P17 · Engineering assumption. Use 8 concurrent requests and 24 in a burst for a small local drill until founders supply a field forecast. Require zero unexpected failures, no duplicate or lost confirmations and p95 under 2 seconds. [Measured results](docs/phase-6-evidence.md) cannot establish hosted capacity.
- P18 · Release defaults. Authenticated work remains development-only. Use the website maintenance response and separate database containment. No live analytics collector. Compute private reports from approved, deduplicated observations with test traffic excluded. [Release record](docs/release.md) and [app handoff](docs/app-handoff.md) anchor review dates to an actual controlled opening. No automatic launch or recurring expense.

### 27 December 2026 · Desktop review

- D01 · Founder requested the complete project on the Desktop for VS Code. Use OneDrive/Desktop/skilleria as the physical working tree. The previous Documents path is a compatibility junction. The original planning documents are archived separately. This location supersedes earlier path guidance.

### 27 December 2026 · India homepage

- D08 · Founder requested an original interactive journey from the globe to India. This replaces the opening illustration and the proposed first-screen search form in [Website experience](docs/experience.md). Keep Guwahati as the only pilot market. No change to account access, release approvals or funding.
- P19 · Design choice. Make Find Work jump to the existing search on the same page. Retain a direct /work link and /hire. A local WebGL renderer, illustrated connections and fictional portrait shortcuts introduce the work categories. They carry no user, vacancy or availability data. Support keyboard control, pause, replay, reduced motion and a still fallback. See [browser checks](tests/release-browser.mjs).

### 27 December 2026 · Homepage revision

- D09 · Founder asked for a more complete homepage and a stronger first 15 seconds after reviewing the daylight version. Retain the India journey, Guwahati pilot, availability controls and existing release hold.
- P20 · Design choice superseding P19. Use the full width for Earth at night. Search appears immediately and submits to the existing /work route. Let visitors browse four photographed work categories and switch between the worker and employer guides before entering the public route they need. Images and connection paths are illustrative. Do not infer real people, vacancies or geographic coverage from them. No new data collection, third-party runtime, fees or pilot permissions.

### 27 December 2026 · Full redesign

- D10 · Founder rejected the previous design across the whole site and asked for a realistic Earth from space with a stronger first 15 seconds, plus a better backend. Supersedes D09 and P20 visuals. Guwahati pilot, availability controls and the release hold are unchanged.
- P21 · Design choice. “Every light is someone at work.” The film runs from an eclipse to India at night, and scrolling brings the sunrise from the Northeast. Columns, routes, trades and city labels are illustrative and never indicate vacancies or coverage. India's outline uses the Natural Earth India point-of-view boundary. Do not replace it with a default world map. Phones and data savers load about 0.5 MB of imagery, larger screens add sharper files. Reduced motion, missing WebGL and failed imagery show a still. Anek is self-hosted under the SIL Open Font License. Solar System Scope credit in the footer is a licence condition.
- P22 · Search runs in the database through work_find_v1. Every meaningful word must match as typed, through a reviewed alias (English, Hindi, Assamese, romanised Hindi) or as a near miss. Saved-search alerts use the same rule. Labelled sample listings are allowed in the development database only and carry the word Sample in the interface.

### 27 December 2026 · Logo-led redesign

- D11 · Founder supplied the Skilleria logo, kept only the Earth opening and rejected the remaining type, copy, illustrations and pages. The supplied logo is now the identity. Guwahati pilot, availability controls and the release hold are unchanged.
- P23 · Design choice superseding P21 except its map and licence rules. Black, white and silver, with coloured cloth standing for kinds of work, blade-shaped corners and Red Hat type. The day slider, orbit logo and city illustration are removed. See [Website experience](docs/experience.md). Home copy states only what the product enforces today.
- D12 · Founder removed the opening logo animation, the Earth/India, pause and replay buttons and the scroll prompt, asked for ribbons without visible ends and smoother scrolling, and asked for the footer from their own portfolio, copied exactly.
- P24 · Implementation. Space still pauses the opening from the keyboard, because moving content needs a way to stop. Added Lenis 1.3.32 (MIT, free) for scrolling. The footer keeps the Solar System Scope credit, which the opening's licence requires.
- D13 · Founder then asked for a simpler footer that keeps only the portfolio's Earth, and authorized the push to origin/main.
- D14 · Founder asked for a professional footer. Links are grouped in columns on black, with the Earth reduced to a horizon below them. Push to origin/main authorized.
- D15 · Founder asked for a calmer opening, Google sign-in and a livelier sign-in page. One question shows at a time over India. Google uses Supabase OAuth with PKCE and stays unavailable until a founder adds the keys. Signed-in pages no longer load the footer horizon.
- D16 · Founder rejected the blank "Please wait" page and asked for a professional loading experience on every device. Pages now open with their real title and an outline of their layout, and every tap shows progress. See Waiting in [Website experience](docs/experience.md).
- D17 · Founder said the site was poor on phones and asked for a mobile interface ready to become an app. Every page now shares one app frame on phones. See Phones in [Website experience](docs/experience.md).
- P25 · Implementation. One bottom bar and one kind of sheet replace the page-by-page menus and the account dropdown. Added a web manifest and home-screen icons, but no offline storage, notifications or store work. The native client decision in [app handoff](docs/app-handoff.md) is unchanged.
