# Phase 5 development verification · 26–27 December 2026

Codex began on clean main at 6cdbd8390465054daddd3150595dd2fb1566cd68 matching origin/main and verified the [Phase 4 push](https://github.com/DebugNova/Skilleria/actions/runs/51984455046). The commit containing this record identifies the Phase 5 submission. The founders selected synthetic pricing and asked to leave partner checks open. Test amounts are illustrative. No deployment, customer contact, live checkout, new charge or paid commitment.

## Passed

- Windows, Node 24.17.0 and npm 11.13.0. Baseline `npm run check` and `npm run test:hosted` passed. After implementation, `npm ci --no-audit --no-fund` installed 373 packages with the existing ESLint deprecation warning. No dependency or lockfile change. `npm run db:types` passed. The MCP public schema type output matched hosted.types.ts.
- Final `npm run check` exited 0 on 27 December. Lint, strict types, eight unit tests, fresh database replays, production build, five HTTP tests and all browser suites passed. Q1–Q4 reran locally including private files, session revocation, membership, free applications, hiring, booking conflicts, delivery versions and disputes. Additional direct UPDATE denial, abuse escalation and interrupted inbox tests passed under `node tests/commerce.mjs` and `npm run lint` after the full run.
- [Browser tests](../tests/commerce-browser.mjs) used isolated synthetic sessions with real PGlite queries. Chromium 161.0.8219.4 and WebKit 27.2 exercised keyboard order creation, persistence, cancellation, a lost response after a committed urgent report, retry, isolation from another user, claim, remedy, closure and appeal. Both pages fit 320, 360, 390, 768, 1024 and 1440 CSS pixels in English, Hindi and Assamese. Chromium axe passed for pending billing and both populated phone views. Reviewed the phone captures under ignored test-results. The private routes used no-store and noindex. The test report text was absent from the captured server logs.
- [Local database tests](../tests/commerce.mjs) denied direct select, insert, update, delete and truncate for both API roles across all ten new relations. Anonymous execution, private ingestion, reconciliation and legacy restriction access failed. Invalid totals, changed retries, unrelated accounts, stale writes, expired sessions and insufficient MFA failed. The billing and support projections omit one another's records.

## Q5 results

| Check | Expected and observed | Evidence boundary |
|---|---|---|
| Q5.1 | Failure, cancellation and timeout left free access intact. Wrong signatures and live mode failed. Currency, amount, payer, unknown order and event mismatches entered the exception path. A browser paid command failed. One ₹499 success plus three identical replays, a new ID for the same operation and a late failure left one posting and one active plan. | Synthetic pass. Private fixture HMAC local only. Hosted replay used operator SQL. Partner webhook open. |
| Q5.2 | Duplicate order retries returned one pending order. Explicit renewal extended access. Failed renewal entered grace. Cancellation ended grace. After expiry the next seat and eleventh pending listing failed. The test invoice remained visible. Free applications passed Q3. | Passed for test-1. Time changes only in disposable local PostgreSQL. |
| Q5.3 | Two independent finance actors had to authorize refunds. Replaying each refund had no second effect. Failed transfer blocked retry until a matching statement. A one-paise mismatch failed. A late settlement for the failed attempt failed. A new operation settled, reversed and reconciled. A separate chargeback opened a case. | Synthetic pass locally. Provider transfer, refund, reversal, chargeback and settlement reports open. |
| Q5.4 | Unrelated and duplicate reviews failed. Both sides reviewed, a recipient replied, challenged and attached text. Removal excluded the rating. The original reviewer could not reclaim the appeal. A different reviewer restored the rating and closed the case. Unsafe work and harassment went to leads. A reviewer escalated abuse. A single suspension proposal left the account active until a second lead decision. | [Identity](../tests/identity.mjs), [work](../tests/work.mjs), local commerce and manual hosted checks. |

### Synthetic booking statement in INR paise

| Checkpoint | Collected | Returned | Net sent | Clearing balance |
|---|---:|---:|---:|---:|
| Partial refund | 105000 | 5001 | 0 | 99999 |
| Failed transfer, correct statement | 105000 | 5001 | 0 | 99999 |
| Retried transfer settled | 105000 | 5001 | 99999 | 0 |
| Transfer reversed | 105000 | 5001 | 0 | 99999 |
| Remaining refund | 105000 | 105000 | 0 | 0 |

Each posting pairs equal debits and credits. Independent fixture values matched the journal and order. The development fee is zero. No partner statement was available.

### Wage dispute drill

A worker completed a shift, disputed the employer's payment declaration and added a protected shift note. The employer could not inspect the worker's support ticket. An independent reviewer claimed the linked employment issue, reviewed the evidence, returned the wage to due and recorded the follow-up. The reviewer closed the support case. The employer declared payment again and the worker acknowledged. The worker and employer reviewed each other. No order or platform wage receipt was issued.

## Hosted integrity

Confirmed skilleria-dev in Mumbai on Free and the prior four migrations, then applied 20261226181659_commerce once via MCP and aligned the CLI-created filename. All ten tables had RLS enabled and no authenticated table access. The private ingester and earlier unguarded identity routine lacked authenticated execution grants. Security and performance advisors returned only informational private RLS, unused index and foreign key index findings. Health returned none. Review index usage before field load.

The [manual HTTPS runner](../tests/hosted-commerce.mjs) used four isolated confirmed identities. Two staff enrolled separate verified TOTP factors. MFA alone did not grant staff authority. After out-of-band assignment, the owner raced two order requests against one verified synthetic team. Only one succeeded. The seller had no access. Operator-only replay and reconciliation verified exactly one charge of 49900 paise. The completed project supported two participant reviews. The appeal preserved seven history entries. A harassment report reached the lead queue. All clients signed out.

Cleanup was scoped to the four test IDs and matching synthetic addresses. Rechecked zero users, sessions, factors, staff, accounts, teams, projects, reviews, cases, history, orders, events, journal entries, statements, outbox and audit rows. `npm run test:hosted` passed after cleanup, including anonymous denial for commerce_v1. No standing staff, fixtures or credentials remain in the application.

## Repaired failures and skipped checks

The first lint run flagged a plain link to support. Replaced it with a Next link. The browser drill initially inspected a closure form before it mounted. Waited for attachment. Splitting billing and support responses exposed an invoice render on the support page. Gated the invoice section and added projection tests. Fixed a variable collision in the wage test and moved grant-test column discovery before switching roles. No unresolved local test failure.

Physical Android and iPhone, Firefox, manual screen readers, qualified translation and policy reviews, staffed support, load testing and the full cross product of every write and failure mode remain unverified. Alerts are in-app only. Evidence is limited to text. No previous manual hosted Q2–Q4 runners were repeated. The hosted Q5 drill and local regression suites cover different boundaries.

**Resume Q5.1 and Q5.3** when the founders have approved a named test partner, supported settlement model, commercial rules and secure sandbox configuration. Implement its order and webhook adapters and match real sandbox statements against all five checkpoints. Do not enable live checkout or begin Phase 6 from this evidence.
