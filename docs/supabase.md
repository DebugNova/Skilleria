# Supabase setup and safety runbook

[Project](../README.md) / [Contracts](contracts.md) / [QA](qa.md)

**Development configured** — skilleria-dev in Mumbai on Free. See [the verification record](phase-1-evidence.md). Use MCP for development management and the application client for queries. Never replay the initial migration on this project.

## First connection

1. Inspect the tools actually exposed. Record supported operations and whether the connection is read-only, scoped to a project or allowed to manage an account. Do not request tokens in chat.
2. Identify the intended organization, region, current project inventory and pricing. If more than one plausible organization exists, ask which to use. A scoped connection may lack project creation. Use an authorized empty project if supplied. Avoid duplicates.
3. For a fresh target, propose `skilleria-dev` in a suitable available region near the launch market. Check the current cost and applicable authorization before creation. No plan upgrades or production creation by implication. Verify readiness and a non-secret project alias. Narrow subsequent access to development.
4. If only a project-scoped connection is available without an empty target, request an appropriate new development project or the specific provisioning capability. Continue the local build. Never reset an existing project to simulate a fresh one.
5. Configure local environment through a protected secret store or ignored file. Maintain an example with blank fields. Record completion status, never the values. Preview uses synthetic data and separate credentials. Keep agent tooling away from live customer data.

## Configuration inventory

| Name or setting | Boundary and use |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser configuration. Protect data independently with grants and row-level policies. |
| `SUPABASE_SECRET_KEY` | Optional server-only privileged adapter. Avoid when the user's own session works. Never bundle, log or expose in source maps. |
| Database connection, CLI credentials and deployment secrets | Local or CI secret store only. Use distinct permissions by environment. |
| Site origin, exact auth return paths, email sender, recovery templates | Separate dev and production lists. Reject arbitrary external redirects. |
| SMS provider, templates, abuse limits and provider approvals | Optional phone flow. Verify India delivery requirements and cost before enabling. |
| Payment server credentials, webhook verification secret, notification provider | Server-only and distinct by environment. Rotate on suspected exposure. |

## Migration discipline

- Use one canonical history in `supabase/migrations`. Each schema change has a reviewed migration with constraints, indexes, grants, row policies and a rollback or forward repair note. Never rely on manually edited dashboard state.
- Start with catalogs. Next add identity and organizations, work, service and freelance records, payment and case records, then reporting and release hardening. Use the [record map](contracts.md) and apply only what the phase needs.
- Test replay from empty in a disposable local instance. Seed synthetic users through supported test setup. Test policy decisions as anonymous, unrelated user, owner, organization member, reviewer and revoked user.
- Inspect hosted migration history before applying. Choose one deployment path for a given change. When MCP applies a migration, reconcile its assigned identifier with the checked-in history before using another tool. Stop on unexplained drift. Never blindly apply the same SQL twice.
- After application, compare schema and history, regenerate database types, run permission and integration checks and review security and performance findings. Record migration IDs and unresolved findings in STATUS.
- For live changes, use reviewed deployment automation, a backup, backward-compatible additions, safe backfill and verified reads before later removals. Test restoration on a separate target. Never run local reset or test seeds against hosted production.

## Authorization checklist

- [ ] Enable RLS on every API-exposed table from its first migration. Grant only required operations. Check both existing rows and proposed writes. Test alternate API access, not just screen routes.
- [ ] Separate self-editable fields from staff roles, approvals, verification, prices and ledger state. Use restricted schemas or safe projections for private fields. Check view behavior and limit execution of database functions.
- [ ] Default to invoker rights. Review any elevated routine for fixed search path, explicit authorization, minimal execute grants and auditing. Avoid relying on user-editable metadata for staff privileges.
- [ ] Create private areas for evidence, resumes, case files, deliverables and message attachments. Test object read, list, upload, overwrite and delete separately. Validate type and size, quarantine suspicious content and use short-lived access after authorization. Avoid putting names or phone numbers in object paths.
- [ ] Scope subscriptions and realtime channels by membership. Check access again after role removal. Prevent shared caches from mixing sessions.
- [ ] Set auth rate limits, sender identity, session handling and staff MFA. Test recovery, revocation, disabled accounts, abuse protection and delivery failures. Use verified server-side identity for protected actions.
- [ ] Check backup features of the chosen plan. Preserve object bytes and configuration separately from database records. Test restore and confirm private objects remain private.

## Official references for the implementing agent

Recheck the live documentation before provisioning. [Supabase MCP](https://supabase.com/docs/guides/ai-tools/mcp) · [API keys](https://supabase.com/docs/guides/getting-started/api-keys) · [Server-side clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client) · [Phone login](https://supabase.com/docs/guides/auth/phone-login) · [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Storage](https://supabase.com/docs/guides/storage/security/access-control) · [Migrations](https://supabase.com/docs/guides/deployment/database-migrations) · [Backups](https://supabase.com/docs/guides/platform/backups) · [Going into production](https://supabase.com/docs/guides/deployment/going-into-prod)

## Identity operations · 26 December 2026

Migration 20261226103909 follows 20261226064920. Do not replay either on Mumbai. The public wrappers are identity_v1 and passport_v1. The private schema intentionally has RLS enabled without direct client policies. Avoid adding it to exposed schemas. For emergency containment revoke execute on both wrappers and their private entry points, preserve records and repair forward. No new Storage bucket or paid service is necessary. Evidence and CV text live in identity_private.documents with permission-checked reads.

Keep email confirmation enabled. Use the exact development callback, short-lived links, a separate browser profile per actor and authorized test inboxes. Phone sign-in remains disabled. Before real registration approve the sender, redirects, session settings, rate limits, account eligibility, retention and localized templates. Do not enable real uploads before content and retention review.

Provision staff out of band only after owner authorization. An operator checks the intended test user's confirmed identity and verified TOTP factor, then records that pair in identity_private.staff with reviewer or lead authority. Never derive either from user metadata. Require a fresh AAL2 session using that exact factor. To suspend staff immediately, restrict the account through an authorized database operator and revoke its sessions. Preserve assignment and decision history. No standing test staff remain.

Use [Supabase sessions](https://supabase.com/docs/guides/auth/sessions), [Auth testing](https://supabase.com/docs/guides/auth/testing-auth-flows) and [generateLink](https://supabase.com/docs/reference/javascript/auth-admin-generatelink) for future integration testing. Keep all admin operations outside the app.

## Employment operations · 26 December 2026

MCP applied 20261226115602_work once after 20261226103909_identity. The public invoker functions are work_board_v1() and work_v1(text,jsonb). The private work_private schema is intentionally unexposed. Nine tables have RLS without direct client policies. Keep anon limited to the board wrapper and its safe projection. The account trigger disables sharing on consent withdrawal. For containment, revoke execution on the wrappers and the corresponding private browse and act functions. Preserve agreements, case evidence and audit history. Repair forward.

Confirm the exact target and migration history before running `npm run test:hosted`. The smoke test reads the board and expects private access denial for anonymous requests. Manual authenticated tests require isolated test inboxes and an out-of-band MFA assignment. See [test evidence](phase-3-evidence.md). No CI secret or standing staff grant. Do not copy test credentials, fixtures or real contacts into the repository. Before a future deployment review Data API access separately from route gating. Keep the development board isolated from public operation.

## Services and freelance operations · 26 December 2026

Migration 20261226173326_commissions follows 20261226115602_work. Keep commission_private unexposed. Only the board projection is anonymous. For containment revoke execution on public.commission_v1, public.commission_board_v1 and their commission_private.act and board implementations. Preserve evidence, the cross-workflow schedule guard and prior migrations. Repair forward. Do not replay on Mumbai. No storage bucket, paid service or secret key is needed.

Use [Q4 evidence](phase-4-evidence.md) for the hosted method and cleanup. The runner requires five isolated test identities and one temporary verified reviewer factor. Check active sessions and dependent records before any fixture cleanup. Never copy test inputs to logs. Run the public smoke test again after cleanup.

## Commerce and trust · 26–27 December 2026

MCP applied 20261226181659_commerce once after 20261226173326_commissions to skilleria-dev on Free. Do not replay it. Ten commerce_private tables use RLS with no client policies or direct grants. Only authenticated clients can invoke public.commerce_v1 and the checked commerce_private.act dispatcher. Never expose the schema, ingest, reconcile or identity_private.legacy_action. No Edge Function, external webhook, new Storage bucket or privileged app key is configured.

For an incident revoke execution on both commerce entry points, keep the restriction guard in place, preserve audit and journal history and repair forward. Staff still require a designated verified factor. Additional finance access is an out-of-band grant to commerce_private.finance for authorized staff only. Revoke sensitive assignments and sessions when access changes. No standing assignments remain.

The [manual runner](../tests/hosted-commerce.mjs) requires four isolated development identities supplied only in process memory in buyer, seller, reviewer and lead order. Verify an empty target, allow the two staff to enroll factors, then bind only those verified factors and supply a synthetic approved team and completed project. After the race, check the single pending test order before operator-only event replay and reconciliation. Sign out, verify ownership, clean up only runner-owned objects in dependency order and verify zero remaining fixtures. Never run against production. See [Q5 evidence](phase-5-evidence.md).

## Phase 6 development verification

No schema change. Recheck all five versions and the approved alias before testing. For the second-client exercise prefer an approved test inbox and supported Auth admin setup. Verify that the two synthetic identities belong to the drill. Use disposable in-memory credentials, no external delivery and no privileged key in the app. Inspect only aggregate counts. After both sessions are revoked, check ownership and remove only matching test documents, notices, audit and consent fixtures, test accounts and synthetic identities in dependency order. Preserve unrelated users and all real audit records. Stop if ownership is uncertain.

The [restore test](../tests/recovery.mjs) uses the PostgreSQL data directory from disposable Q5. Development documents and attachments live in private database tables. For a real environment follow [Supabase backup guidance](https://supabase.com/docs/guides/platform/backups) and [API hardening guidance](https://supabase.com/docs/guides/api/securing-your-api). Inventory file bytes separately if Storage is introduced. Record separate configuration, secrets, sender and provider recovery procedures privately. Never restore the local test archive into a hosted project.

## Search and sample data · 27 December 2026

20261227135815_search was applied once to skilleria-dev after 20261226181659_commerce. Do not replay it. work_private.aliases holds search words with no client grants. work_find_v1 is the only new public function. To add a word, write a new reviewed migration and extend tests/search.mjs. To contain a problem, revoke work_find_v1 and work_private.find.

scripts/sample-data.mjs refuses any project whose name does not end in -dev. Give it SUPABASE_ACCESS_TOKEN in process memory only. Sample accounts have no password and use example.invalid addresses. Rerunning add refreshes the dates. Run remove before inviting anyone outside the team.

## Google sign-in

The app is ready. /login and /join ask the project whether Google is switched on and enable the button by themselves. A founder has to supply the keys, because they belong to a Google account.

1. In [Google Cloud](https://console.cloud.google.com/auth/clients/create), set up the consent screen as External, then create an OAuth client of type Web application.
2. Under Authorized JavaScript origins add http://localhost:3001 and http://localhost:3000.
3. Under Authorized redirect URIs add the callback URL shown on the project's Google provider page in Supabase. It ends in /auth/v1/callback.
4. In Supabase, open Authentication, Sign In / Providers, Google. Paste the Client ID and Client Secret, switch it on and save. Never put the secret in this repository or in chat.
5. In Authentication, URL Configuration, add http://localhost:3001/auth/callback and http://localhost:3000/auth/callback to the redirect URLs.
6. Reload /login. The note under the button disappears and the button works. Google shows only added test users until the consent screen is published.

Production needs its own client, domain and consent screen review. Public sign-in stays closed under the release hold.
