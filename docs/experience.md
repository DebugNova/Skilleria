# Website experience

[Project](../README.md) / [Contracts](contracts.md) / [QA](qa.md)

## Proposed homepage

The first viewport should answer three questions. What work can I find? Where is it? What do I do if I need people?

- **Header** — Skilleria wordmark, Guwahati selector, Find Work, Services, Freelance, Careers, language, sign in and a prominent Hire Talent button. On phones use a compact bar and labelled menu.
- **Opening** — “Find work in Guwahati” with a search field for role or skill, locality picker and search action. A visible “I need people” link starts the employer path. Let people browse without creating an account.
- **Discovery** — “This week”, “Part-time”, “Full-time” and “Contracts” filters followed by real open opportunities. Show pay, hours, locality, time posted and what was verified before asking for a click. Empty results offer nearby areas, flexible dates and a saved alert.
- **Other needs** — “Book a local service” and “Hire a freelancer” lead to distinct searches. Preview the Skill Passport with clear permission controls. Close with safety guidance, employer help, language and policies.
- **Visual direction to test** — Light neutral background, deep ink headings, teal primary actions and amber for schedule changes. Use locally appropriate, licensed imagery only when it helps a decision. Avoid invented testimonials and decorative statistics. Test contrast for every state.

Example listing for development only — “Banquet server · GS Road · Saturday, 4–9 pm · ₹700 per shift · Two openings · Paid by employer after the shift”. Show the complete date, contact policy and exact payment deadline on the detail page. This example is neither an advertised vacancy nor a validated wage recommendation.

## Route contract

Paths are proposed. Record changes here alongside redirects and access tests. Bracketed segments are identifiers. A route guard is only the first check.

| Route family | Audience | Core screens and primary action |
|---|---|---|
| `/`, `/work`, `/work/[id]` | Public | Home, results, job terms, apply or report |
| `/careers`, `/passport`, `/p/[token]` | Public guidance, owner, permitted viewer | Career tools, CV, references, field preview, revoke share |
| `/hire`, `/business/[org]` | Visitor, approved team | Employer entry, organization, team, posting editor, applicant pipeline, staffing calendar, plans |
| `/services`, `/services/[id]`, `/bookings/[id]` | Public discovery, participants | Search, quote, compare, confirm, manage or rebook |
| `/provider` | Provider | Catalog, availability, credentials, earnings and requests |
| `/freelance`, `/projects/[id]`, `/contracts/[id]` | Public briefs, authorized participants | Brief, proposal, award, revisions, milestones |
| `/join`, `/login`, `/auth/callback`, `/recover`, `/onboarding` | Guest or account | Verify, recover, choose role, resume safely |
| `/dashboard`, `/applications`, `/saved`, `/schedule` | Account | Next action, timeline, alerts, attendance, offers |
| `/inbox`, `/notifications`, `/settings` | Account | Threads, preferences, language, security, consent, export and closure |
| `/billing`, `/orders/[id]`, `/cases/[id]` | Permitted account | Summary, status, receipt, dispute, appeal |
| `/admin` | Scoped staff | Moderation queues, cases, users, businesses, money exceptions, markets, reports, audit |
| `/help`, `/safety`, `/contact`, `/legal/[slug]` | Public | Accessible reporting, grievance contact, terms, privacy, fees, cancellations and refunds |

## Interaction rules

- On mobile, offer Home, Discover, Activity, Inbox and Account after sign-in. Keep the current role visible. Switching roles preserves drafts but reloads authorized data. Use a single primary action per detail view.
- Always design loading, empty, populated, error, offline, unavailable, expired, restricted and success states. Keep drafts after recoverable failures. Recheck stale offers, slots and prices before submission. Never claim success on a timeout.
- Use real labels, visible focus, keyboard order, screen-reader announcements, accessible date entry and text alternatives. Avoid colour-only signals. Target WCAG 2.2 AA and comfortably sized touch targets. Test 200% zoom and 320 CSS pixel reflow.
- Use translation keys for label, validation, notification and email copy. Store locale preference independently of locality. Test Assamese script, Hindi wrapping, font fallback and English fallback. Translate interface content separately from user-supplied descriptions.
- Render INR with Indian digit grouping, distinguish per hour, shift, month and milestone, and display the timezone for remote work. Use full dates for critical deadlines. Show workers expected pay and show customers total charges.
- Show locality publicly. Reveal precise directions and contact details only to entitled participants at the agreed point. Strip photo metadata where feasible. Private pages and share tokens stay out of analytics, search indexes and previews.

## Implemented in Phase 1

Public search uses /work, /services and /freelance. Search, area, kind and cursor survive refresh via the URL. The language preference is separate. Guidance is available at /hire, /careers, /help and /safety. Reserved routes show a noindex unavailable state. /error offers retry and unknown paths return 404. See [verification](phase-1-evidence.md).

## Implemented in Phase 2

Account routes are enabled for connected development. /join, /login, /recover and /auth/callback use email and PKCE. /dashboard, /onboarding and /provider offer progressive profile editing. /passport includes visibility, print and revocation. /business lists teams and /business/[org] checks current membership. /settings includes authenticator enrollment. /notifications and /inbox show in-app updates only. /admin requires a designated staff factor. /legal/terms and /legal/privacy show unapproved development terms.

Public links use /p/view and invitations use /business with the capability after a hash. This replaces path tokens to keep secrets out of HTTP request targets. Links and QR codes share the same projection. Access is checked on fetch and refreshed on visibility, reconnect and a 15-second foreground interval. A copied or printed record cannot be recalled. Use only synthetic data.

## Implemented in Phase 3

In connected development, /work supports a URL-backed role, area, kind and optional pay unit, experience, day, duration and remote filters. /work/[uuid] displays reviewed terms and returns there after sign-in. /saved holds favourite openings and searches. The home feed shows up to six matching development entries. No examples are inserted into empty markets.

Use /hire for the approved team editor, opted-in availability and pipeline. /careers brings together CVs, selected evidence, application history and internal guidance. /applications, /schedule and /inbox share the same participant view with timeline, offer differences by version, attendance, private thread and reporting. /admin also shows hiring moderation and the exception queue. Restricted operations use the database contracts even when invoked directly.

Dates use India time. Enter rupees in the editor. The client converts to integer paise before submitting. Recheck on foreground, reconnect and a 15-second foreground interval. Attendance code entry opens 30 minutes before a shift. A change in offer version clears the acceptance checkbox. Delivery is in-app only.

## Implemented in Phase 4

Connected development uses /services and /services/[uuid] for moderated service discovery and requests. /provider lists availability and appointments by time. Open /bookings/[uuid] from My activity to compare quotes, manage changes and finish the visit. Use /freelance and /projects/[uuid] to browse reviewed briefs. /contracts/[uuid] is the participant workspace from draft through delivery. /schedule, /inbox, /notifications and /admin combine applicable journeys. All these development pages are noindex. The released public catalog flags remain off.

Separate the original quote from later versions and mutually agreed changes. Transaction status always shows payments disabled. The address, conversation and files stay out of public responses, URLs and page metadata. After reconnect, recheck participants and reload the latest page. Earlier messages use the oldest visible ID as a cursor. [Walkthrough](development.md#try-phase-4).

## Phase 6 candidate

The eight public paths share the route allowlist in src/domain/routes.ts. Only clean English production URLs on the validated HTTPS origin have a canonical link and public preview. Local and preview environments disallow crawling. Private pages use noindex and no-store. Terms, Privacy and Fees outside development explain the current limits without soliciting consent. Public sign-in, team creation and support intake remain unavailable. Development retains the dev-1 flow. The mobile loading placeholder reserves the viewport to avoid moving footer links while the catalog arrives. [Evidence](phase-6-evidence.md).
