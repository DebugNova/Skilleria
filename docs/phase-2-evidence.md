# Phase 2 verification · 26 December 2026

Codex tested the Phase 2 tree based on GitHub main c8e2dd0. The commit containing this record identifies the submitted revision. Use the [Actions history](https://github.com/DebugNova/Skilleria/actions) for independent clean-checkout results. Scope is synthetic development on Windows, Node 24.17.0 and npm 11.13.0.

## Q1 and shared checks

| Command | Result |
|---|---|
| npm ci --no-audit --no-fund | Passed, 373 packages, existing ESLint 9 deprecation warning |
| npm run test:hosted | Passed before identity work and after migration. Anonymous HTTPS catalog RPC returned all five areas |
| npm run check | Passed lint, strict types, six unit tests, database checks, production build, five integration tests and both browser suites |
| npm run test:db and npm run lint | Passed again with expanded transfer, expiry, deletion and delivery checks |
| node node_modules/playwright-core/cli.js install chromium webkit | Installed matching Chromium 161.0.8219.4 and WebKit 27.2 |

The public suite covers publication, denial of anonymous writes, catalog filters, errors, navigation, keyboard focus, 200% reflow, reduced motion, offline recovery, noindex and no-store. Both engines passed widths 320, 360, 390, 768, 1024 and 1440 with English, Hindi and Assamese on the home and Passport screens. Reviewed phone and desktop sign-in layouts. Chromium axe passed on public screens, join, Passport and settings. The static bundle check excludes exactly the SDK's literal prefix comparison and continues to reject secret keys. No unredacted Auth fixtures or session values belong in evidence.

## Q2 results

| ID | Expected and observed | Environment |
|---|---|---|
| Q2.1 | Signup and recovery forms requested PKCE and completed callbacks. Hosted signup verification issued real sessions. An expired recovery link failed. A fresh recovery changed the password, repeat use failed, a second password login succeeded and revocation denied that session's still-held access token immediately. | Browser test Auth transport for form callbacks, hosted Supabase Auth for confirmation, recovery and revocation |
| Q2.2 | Saved a worker profile without CV, switched to recruiter, created a team, accepted a confirmed-email invitation in a separate session and returned to worker. Revocation removed the team, denied old routes, file and write attempts. No subscription channel exists. Transfer reset verification and blocked prior evidence. | Both browser engines, restricted SQL and hosted API. Transfer checked locally |
| Q2.3 | Only chosen skills were visible to a stranger. Old links stopped working after revocation or expiry. Bad files, cross-user access and applicant self-review failed. Real TOTP alone granted no authority. A designated hosted reviewer claimed, read, approved and immediately lost evidence access. Audit persisted. | Browser contexts, restricted SQL and hosted API. Expiry, rejected uploads and self-review checked locally |
| Q2.4 | Export omitted unrelated contacts and documents. Withdrawing consent disabled marketing. Closure preserved a synthetic report and blocked re-enabling marketing. Hosted Chromium signed in, saved, reloaded, withdrew, requested closure and signed out. | Both browser engines, restricted SQL and hosted API. Case retention checked locally |

### Hosted exercise and cleanup

Supabase MCP confirmed skilleria-dev in ap-south-1 on Free, with catalog migration 20261226064920 and no user accounts before testing. Applied identity once and used the assigned ID 20261226103909. Regenerated src/lib/supabase/hosted.types.ts. Advisors reported no health findings, 11 informational RLS-without-policy notices on intentionally inaccessible private tables and 14 informational unused indexes. No warning or error findings.

The saved CLI management credential returned 401. MCP remained connected. For isolated development testing, provisioned four synthetic Auth records and time-limited test inbox records through MCP. Used the public Auth verifyOtp and password APIs with the development publishable key. No real emails or SMS were sent. A first test fixture had the wrong token field and a stale recovery timestamp. Corrected only the synthetic fixture, then checked successful, expired and single-use outcomes. A test-only reviewer grant was bound to a verified MFA factor. After sign-out, removed only these test records and verified zero remaining test accounts, test businesses and staff grants. No database reset, catalog replay or project change.

The hosted harness tests/hosted-identity.mjs is opt-in. Use a secure test runner with APP_ENV=development, the ignored public configuration and ephemeral Q2_TEMP fixture objects containing id, synthetic email and token_hash. Never log inputs. The recovery mode accepts one recovery fixture and optional --browser for a fresh test account. The owner mode accepts two new signup fixtures. The reviewer mode accepts one separate signup fixture and waits for out-of-band assignment after TOTP verification. Only target an isolated authorized dev project. Prefer the supported Auth Admin generateLink test inbox when available. Revoke sessions and remove only runner-owned synthetic records after each run. CI has no hosted secrets.

## Limits before public use

External email delivery, real contact-change messages, production sender templates, physical Android and iPhone, Firefox, manual screen readers, native speaker review, field performance and formal policy approval remain open. Phone and outbound marketing are disabled. Tests cover representative invalid, stale, duplicate, disconnected and denied actions, without exhaustively combining every failure with every command. Free-text filtering cannot detect all personal information typed by a user. Use synthetic data only. Uploads accept plain text only. Review privacy copy, retention, abuse controls and the upload policy before opening registration. No live release is authorized.
