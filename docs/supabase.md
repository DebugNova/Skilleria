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
