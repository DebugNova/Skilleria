# Application architecture

[Project](../README.md) / [Supabase](supabase.md) / [Contracts](contracts.md)

## Proposed stack and project layout

Choose maintained compatible versions during Phase 1. Record exact versions, commands and any cost in the repository. Start with one deployable web app and one codebase.

| Path to create during implementation | Responsibility |
|---|---|
| `src/app` | Next.js routes, layouts, metadata, loading and error boundaries |
| `src/components` | Accessible shared primitives and composed views |
| `src/features` | Identity, organizations, work, bookings, contracts, trust, billing and staff interfaces |
| `src/domain` | Portable TypeScript schemas, status rules, money helpers and error codes with no DOM dependency |
| `src/server` | Request authorization, provider adapters, versioned handlers, scheduled jobs and observability |
| `src/lib/supabase` | Separate browser and request-scoped server clients, generated database types |
| `src/i18n` | English, Assamese and Hindi catalogs and formatters |
| `supabase/migrations`, `supabase/tests` | Ordered schema and access changes, policy and integrity tests |
| `tests` | Fixtures, unit, integration, accessibility, race and browser scenarios |

Use the simplest supported host with suitable commercial terms. Do not assume a personal free plan covers the production business. Keep secrets in deployment configuration. No production credentials in preview builds.

## Request flow

1. A browser requests public, paginated inventory or an authenticated private view. Cache only genuinely public fields. Scope private queries to the current session and selected organization.
2. Validate input and the authenticated principal on the server. Resolve membership, authorization and market settings. Never trust a browser-supplied price, role or owner.
3. For high-impact writes, call a narrowly permitted database transaction that checks capacity, terms and state version. Save the result, audit event and outgoing notification atomically.
4. A background worker handles queued notifications, expiry, reconciliation and retries. Use a lease, deduplication, bounded retries, alerting and a replayable failure queue. Logs carry correlation IDs, not message bodies.
5. Realtime updates are optional hints. Re-fetch the authoritative record after reconnect. A dropped socket may delay a badge but cannot lose a booking.

## Proposed portable API

Expose a stable contract where another client will need the same action. Document request and response examples, validation, permissions and error cases in an OpenAPI file during implementation. Do not duplicate business logic across routes, server actions and future apps.

| Example | Key invariant |
|---|---|
| `GET /api/v1/opportunities?market=guwahati&cursor=…` | Public projection, deterministic cursor, maximum page size |
| `POST /api/v1/opportunities/{id}/applications` | Actor from session, accepted terms version, one active application |
| `POST /api/v1/offers/{id}/accept` | Check expiry, availability, version and capacity atomically |
| `POST /api/v1/quotes/{id}/accept` | Request owner, approved quote, no overlapping booking |
| `POST /api/v1/milestones/{id}/submissions` | Authorized freelancer, protected file references, immutable version |
| `POST /api/v1/orders` | Owner and charge eligibility checked, totals calculated on server |
| `POST /api/v1/reports` | Rate limited, protected evidence, opaque case reference |
| `POST /api/webhooks/{provider}` | Verify original payload per provider, deduplicate, process asynchronously |

For a retryable action, send an idempotency key and expected version. Same actor, key and payload returns the original result. A changed payload with the same key is rejected. A filled shift returns HTTP 409 with code `SHIFT_FULL`, localized guidance and a refresh action. Use consistent codes for sign-in, denied access, invalid fields, stale terms, throttling and temporary failure.

## Mobile handoff

Before Phase 6 closes, test an independent client against development. Document session refresh, trusted callback and deep-link destinations, pagination, file-upload limits, offline conflict handling, notification preferences and API compatibility. Keep vendor secrets server-side. Share data contracts and rules with the app. Select native navigation and interface technology later from actual phone usage.

## Reliability and cost

Start with indexed queries by market, state, skill and time. Measure plans before adding search infrastructure. Cap file sizes and request volume. Budget email, SMS, storage, backups and egress. Monitor slow actions, error rate, queue age, database limits and provider spend. Keep a disable switch for each paid or high-risk feature.

## Phase 3 implementation

[src/domain/work.ts](../src/domain/work.ts) defines portable types and India-time search. [Work screens](../src/features/work/) reuse the identity client and authenticated shell. The server homepage uses an anonymous, separate board read in development. The browser never holds elevated credentials. No production route enables employment writes.

The [employment contract](contracts.md#phase-3-employment-contracts) implements actions through Supabase RPC, in place of the illustrative REST paths above. Lock actor, job and application within the request transaction. Restrict direct access to the underlying records. Status and expiry are computed at read and decision time. Audit and in-app outbox events commit with the action. No scheduled service runs. Board and workspace responses are intentionally scoped to a small development cohort. Add pagination, bounded history and measured polling/load budgets before live use.

## Phase 4 implementation

[Domain contracts](../src/domain/commissions.ts) define the server summary, paise conversion, route selection and closed payment boundary. [Screens](../src/features/commissions/) reuse the signed-in shell and locale. [The migration](../supabase/migrations/20261226173326_commissions.sql) uses separate state transitions for physical appointments and milestone work. A shared project row serializes awards, and a provider transaction lock also covers the trigger on Phase 3 employment agreements. Offers, addenda, deliveries and audit events retain history. PostgreSQL stores bounded attachments in an unexposed schema.

The development desk polls in the foreground every 15 seconds and on reconnect. It retrieves metadata and 20 recent messages per thread. File bytes are requested separately. Keep the cohort small until history and listing pagination, quotas, monitoring, availability rules and measured load budgets are reviewed for launch.
