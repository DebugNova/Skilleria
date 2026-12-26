# Phase 3 verification · 26 December 2026

Codex tested the development tree based on main 15f8f9a. The commit containing this file identifies the submission. Compare that SHA with the [GitHub Actions run](https://github.com/DebugNova/Skilleria/actions/workflows/check.yml). No deployment. All test people, employers and terms were synthetic.

## Shared checks, Q1 and Q2

| Check | Result |
|---|---|
| Starting point | Clean main matched origin/main after fetch. The preceding push workflow succeeded. Windows, Node 24.17.0 and npm 11.13.0. |
| npm ci --no-audit --no-fund | Passed, 373 packages. Existing ESLint 9 deprecation warning. No dependency or lockfile change. |
| npm run check | Passed lint, strict types, seven unit tests, empty migration replays, Q2 and Q3 restricted-role SQL, Next production build, five HTTP integration tests and all three browser suites. |
| npm run db:types | Passed local schema generation and both role checks. MCP regenerated hosted.types.ts. The two work functions were the only additions to hosted public types. |
| npm run test:hosted | Passed catalog HTTPS before implementation. After migration, catalog and empty work board reads passed. Anonymous work_v1 execution was denied. |
| Q1 | Home, no listings, URLs, localization, navigation, offline/retry, keyboard, reflow, reduced motion, labels, canonical/noindex, cache, safe output, private bundle checks, anonymous write denial and publication controls passed. |
| Q2 | Restricted roles, recovery, team removal, Passport visibility and revocation, ownership, evidence, MFA, reports, export, closure and retention passed. Hosted Auth verified two separate confirmed users and a reviewer, rejected an expired recovery, accepted a fresh recovery once, changed a password, revoked another session and denied the stale token. Hosted Chromium saved, reloaded, withdrew optional consent and closed an account. A real TOTP alone granted no staff role. Assigned review and evidence expiry passed. |

Chromium 161.0.8219.4 and WebKit 27.2 ran the public, identity and work journeys. Home, Passport and the employer editor fit 320, 360, 390, 768, 1024 and 1440 CSS pixels in English, Hindi and Assamese. Chromium axe checks include the editor, gig detail and Careers. Browser actors use distinct contexts, test Auth transport and actual PostgreSQL in disposable PGlite. Reviewed signed-out /work and /hire at 1280 and /careers at 390 on the running development server. Connected development uses real Supabase Auth.

## Q3 result matrix

| ID | Expected | Observed and test boundary |
|---|---|---|
| Q3.1 | Four valid hiring journeys. Deny missing pay, invalid credentials and overlaps. | Passed. Verified owner, separate reviewer and signed-in worker first posted and applied for a gig without CV. Chromium and WebKit posted, moderated, applied, offered and accepted each type, then refreshed both sides. Salaried hire confirmed. SQL rejected invalid durations, blank eligibility, zero-width times, absent pay, invalid salary ceiling and missing certificate. Part-time Mon/Wed over two weeks produced three slots after one skipped date. Skilled work checked in, checked out and completed after dual confirmation. |
| Q3.2 | Exactly one winner for the last seat. No duplicate side effects. | Passed. Three simultaneous hosted HTTPS accepts for two seats gave two successes and one SHIFT_FULL. Identical replay returned success with one acceptance event. A second simultaneous race for one seat gave one success and one SHIFT_FULL. Five committed accepts including replacement and permanent hire produced exactly five notices. A conflicting assignment rejected with OVERLAP. Competing pause requests gave one success and one STALE. |
| Q3.3 | Expiry, withdrawal, replacement, exceptions, amendment and wages preserve the timeline. | Passed. Hosted withdrawal left the backup on reserve. A new offer and explicit acceptance filled the place. SQL rejected expired and reused codes, an expired opening and stale terms. Corrected a missed checkout to 285 minutes, agreed independently and issued one record across retry. Reviewed a mistaken no-show, restored attendance and corrected minutes. Disputed employer-reported pay, obtained a staff decision, then recorded a new declaration and acknowledgement. Both sides saw the same timeline. No receipt or payment provider. |
| Q3.4 | Versioned professional hire and worker-selected proof. | Passed. Hosted interview accepted, second offer accepted at ₹40,000 per month, hired with zero shift rows. Local SQL rejected another person's proof, shared one selected record then revoked it. Verified team could read only the selected CV. Deletion stopped access. A second verified business, an unrelated staff session and a removed recruiter could not read the pipeline. |

Further checks included denial of direct reads and writes on all nine new tables as anon and authenticated, denied direct snapshot execution, recruiter revocation, alerts, favourite roles, opt-in talent lists, block and report, retained message evidence and staff self-review denial. A browser interrupted the first application request and retried. Local tests move only synthetic shift times to exercise real-time boundaries without waiting. PGlite serializes transactions. Only the hosted HTTPS tests establish independent concurrent database behavior.

## Populated screen review

The [first push passed CI](https://github.com/DebugNova/Skilleria/actions/runs/51945451226). Review of synthetic screenshots exposed a destination labelled “Confirm hire” and a low-contrast “Work terms” link. The heading and navigation now use “Hire Talent” in the selected language. The action still reads “Confirm hire”. The shared account link style now leaves primary buttons alone. Added regression assertions for the employer heading and worker tab, plus Chromium axe on populated results. Confirmed white text on the teal link at 390 CSS pixels. A fresh local production build using development configuration served /, /work, /hire and /careers with HTTP 200 and no page error alerts.

After both fixes, npm run check and npm run test:hosted passed again. The full local suite included all seven unit tests, five HTTP tests, role and workflow checks, production build and all four browser journeys in both engines.

## Hosted method and cleanup

MCP confirmed skilleria-dev in Mumbai on Free with no users, two existing migrations and the intended tables. Preserved 20261226064920_catalog and 20261226103909_identity. Applied 20261226115602_work once, reconciled the CLI-created local filename and verified hosted history. Security and performance advisors showed 20 informational RLS-without-policy notices for deliberately private tables and 19 informational unused indexes. No warning or error in either report.

The manual [Q2](../tests/hosted-identity.mjs) and [Q3](../tests/hosted-work.mjs) harnesses require an isolated confirmed development target and ephemeral Q2_TEMP test-inbox fixtures supplied by a secure runner. For Q3 use an approved synthetic business owner, a fresh separate reviewer and three workers, in that order. The owner can use a fresh recovery fixture. After the reviewer verifies a new TOTP, an authorized operator binds only that factor out of band. All application actions use the publishable client and each actor's own session. MCP provisioned temporary synthetic Auth rows and one-time inbox entries as in Phase 2. No email delivery, SMS or paid integration. Never store or log inputs. CI never runs the hosted harnesses.

Confirmed zero active Auth sessions after sign-out. Removed only the nine runner-owned users and their dependent synthetic records in a transaction constrained to the exact fixture set. Verified zero accounts, staff, teams, vacancies and enabled categories afterwards. No reset or migration replay.

## Failures fixed and checks deferred

An initial browser test could not locate the work-type field because the select lacked a name. Added it and ran all four paths again. Fixed lint findings on full-page account navigation, ref access and render-time clocks. Fixed the locality default, preserved search filters through sign-in, and reset offer consent on a version change. The expected expired recovery failure returned otp_expired. No outstanding test failure in the local acceptance run.

Physical Android and iPhone, Firefox, manual screen readers, native-language sign-off, field performance, sustained load, production backups, live eligibility, wage policy and human support coverage remain unchecked. Automated failure cases cover representative writes, not every failure permutation per command. Certification is a Passport claim. Free text cannot guarantee removal of all private details. Alerts and reminders are in-app. No public launch, service orders, freelance projects, external course approval or live payments.
