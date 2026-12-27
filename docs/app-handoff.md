# Mobile client handoff · 27 December 2026

**Decision deferred.** Both founders should review a native client six calendar months after the first controlled Guwahati opening. There is no launch date yet. Record the opening in IST and calculate the review date then. If the same problem can be solved on the website within the approved budget, prioritize that change. No native client, store account or new spend is authorized.

## Interoperability

Use [OpenAPI 1.5.0](openapi.yaml), [command contracts](contracts.md) and [the independent HTTP client](../tests/second-client.mjs). Catalog and process health use the website origin. Board and authenticated RPCs use the intended Supabase project. Keep additive fields optional, ignore unknown response fields, stop on unknown states and introduce v2 alongside v1 for incompatible changes. Keep old clients on the last compatible API during migration. Never put the service key, role selection or a price override in a client.

The independent Node client uses raw HTTPS. It read both boards, confirmed anonymous denials and authenticated two isolated test users on Mumbai development. It rotated a session, consented, read all workspaces, replayed one text upload, denied a second reader and checked sign-out. That verifies protocol compatibility. Native secure storage, callbacks and real device behaviour still need device testing.

## Sessions and links

- Use a system browser and PKCE with a fresh verifier, state and exact registered callback. Bind state to the local request and discard it after one exchange. Reject unexpected hosts, schemes, encoded separators and arbitrary return URLs. Do not forward credentials across redirects. Validate app links against the approved HTTPS origin before routing.
- Use OS-protected secret storage for refresh material. Keep access tokens short lived and in memory. Serialize refresh per session and replace rotated credentials together. Clear local secrets, saved capabilities, private previews, caches and pending requests on account change, revocation or sign-out. Check authorization again on foreground, reconnect and before opening an attachment. Staff need the bound verified factor and AAL2.
- Use the [web allowlist](../src/domain/identity.ts) for return destinations. Unknown destinations fall back to /dashboard. Never carry a Passport or invitation fragment into next, logs, link previews, analytics or push notifications. Do not put protected content in notifications or the app switcher.

| Link | After authentication or authorization |
|---|---|
| /work, /work/{uuid}, /hire, /careers | Preserve supported filters or job ID. Reload eligibility and terms before applying. |
| /applications, /saved, /schedule, /inbox, /notifications | Reload the actor's current assignments, bookmarks, messages or notices. Recheck membership. |
| /services, /services/{uuid}, /provider, /bookings/{uuid} | Public listing to participant workspace. Reveal an address only when entitled. |
| /freelance, /projects/{uuid}, /contracts/{uuid} | Brief to participant contract and current milestone version. |
| /dashboard, /onboarding, /passport, /settings | Account owner only. Public projection uses /p/view with a fragment and a fresh passport_v1 read. |
| /business, /business/{uuid} | Invitation capability in fragment only. Bind consumption to confirmed recipient. Recheck team role. |
| /billing, /contact, /admin | Account-scoped orders, protected cases or separately authorized staff. No live checkout. |
| /join, /login, /recover, /auth/callback | Dedicated auth routes. Remove the code before rendering. Do not allow them as return destinations. |

These are development routes. Current production mode exposes only the closed public catalog and guidance. The first page of /api/v1/opportunities omits cursor. Reuse the same filters and next until null. Page size is 12. Pass before for older commission messages. The board and full workspace still require pagination and quotas before broad access.

## Retry and attachment rules

Send cmd and payload. Keep one UUID and the same body for an uncertain mutation. Re-read load after acknowledgement. Persist offline drafts only with consent and encryption. Never auto-accept an expired offer or altered fee. Show INR from integer paise and local dates in Asia/Kolkata. Timeouts do not imply success.

| Signal | Client action |
|---|---|
| 400 INVALID_FILTERS, INVALID, QUALIFICATION, CONSENT | Keep draft and correct the field or collect required consent. |
| 401, SESSION | Refresh once, then reauthenticate. Discard private views immediately. |
| 403, 42501, DENIED, PRIVATE | Stop and clear protected content. Never disclose another user's existence. |
| STALE, CONFLICT, EXPIRED, SHIFT_FULL, OVERLAP | Reload latest terms, times and capacity. Require a new decision and request ID for changed inputs. |
| 429, LIMIT | Pause retries and respect Retry-After. |
| 503, UNAVAILABLE, CATALOG_NOT_CONFIGURED, offline | Offer retry with backoff and jitter. Preserve filters. During maintenance wait at least the advertised interval. |
| Other or unknown | Show localized failure, avoid raw SQL, reconcile server state before retry. |

RPC application exceptions often use HTTP 400 and a P0001 message. Do not assume an HTTP conflict code. Store CVs, authority evidence, chat text and delivery text as plain UTF-8 up to 65,536 bytes. Exclude markup and control characters. Use only decoded RGB samples up to 320 × 320 pixels for commission photos. Never transmit original metadata. Case notes are limited to 500 characters. Use opaque IDs and permission-checked reads. Notifications are in-app only and respect preferences.

## Evidence for the decision

Use [pilot definitions](pilot.md) and a consented, reviewed measurement plan. Separate device class, browser, low-bandwidth retries and first versus repeat use. Count each started journey once, including those abandoned before sign-in only if approved. Measure returns after 30 complete days, missed updates with preferences enabled and time from notice creation to delivery. Keep test data separate. Lab checks showed the same website could recover an interrupted write and reload a job after login. There are no field observations of abandonment, push demand, repeat usage or device mix.

At review, compare the largest measured mobile loss with a web fix on the same cohort. Evaluate Android and iOS separately using observed demand, accessibility, secure storage, upload cost, offline conflicts and notification permissions. Estimate maintenance, store compliance, support, release ownership and API compatibility costs. Require approved funding, named owners, measurable improvement and a migration and rollback plan before committing to either platform.
