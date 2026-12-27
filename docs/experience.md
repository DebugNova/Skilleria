# Website experience

[Project](../README.md) / [Contracts](contracts.md) / [QA](qa.md)

## Look and motion · Phase 6, led by the logo

The founders' logo is two folded ribbons, each turned once by half a circle. Everything visual comes from it.

- **Mark** — src/components/brand.tsx holds the traced paths. Use it in white on black or black on white. Do not recolour or redraw it.
- **Colour** — Black, white and silver only. Colour appears as cloth, and cloth always means a kind of work: gigs red, part-time gold, full-time green, contracts blue, services pink, freelance sky. Text uses the darker tone of each pair.
- **Corners** — Two soft, two sharp, like a blade. Controls swap corners on hover and focus.
- **Type** — Red Hat Display and Red Hat Text, self-hosted under the SIL Open Font License. The rupee sign comes from Mona Sans. Anek covers Hindi and Assamese.
- **Ribbon** — src/silk draws cloth in WebGL2 with no library. scenes.ts lists every use. Both ends of a ribbon always run off screen: never show a cut end. It pauses off screen, lowers its resolution on slow graphics, holds still for reduced motion and leaves plain ground without WebGL.
- **Scroll** — Lenis eases wheel and trackpad with the same settings as the founder's portfolio. Touch stays native, and reduced motion turns it off.
- **Waiting** — A tap is answered at once: a thin line runs along the top, the tapped link looks selected and an open menu closes (src/components/passage.tsx). The next page opens with its real title and menu above a grey outline of its own layout (src/components/bones.tsx). Never show a bare "Please wait" page. When a page's layout changes, change its outline too. After six seconds a notice says the connection looks slow. Saving shows the mark making half turns. The browser remembers only whether someone is signed in, to pick the outline. That grants no access.
- **Fetching ahead** — Hovering or pressing a header or account link fetches the next page's frame in browsers that support speculation rules. Account data is never fetched early.
- **Footer** — Link columns and a legal row on solid black, closed by a low horizon from the founder's portfolio. No words sit on the picture. The pointer moves the sun. src/earth/dawn.ts runs it and public/dawn holds its pictures, fetched only near the foot of a page. Keep the sun on the right, because the mountains' shading is in the picture.

## Phones

The phone layout is the frame a store app would use, so moving to an app should not change how anything works.

- **Bottom bar** — Five places on every page, in src/components/navigation.tsx. Guests see Home, Find Work, Services, Hire Talent and Sign in, or Freelance where accounts are off. Members see Home, Search, Applications, Inbox and Account. It starts at 900 px wide, and also covers phones held sideways.
- **Sheets** — Every menu and picker uses src/components/sheet.tsx. It rises from the bottom edge and closes by a downward pull, a tap outside, the close button, Escape or a tap on a link. On wide screens the menu is a drawer from the right.
- **Account menu** — On phones it replaces the left column and works from public pages too, including sign out.
- **Measures** — Use --top and --foot in globals.css for anything fixed or sticky. They include the notch and the home indicator. --edge is the side margin.
- **Reach** — Bars and menus have targets of at least 44 px. Fields use 16 px type, because iOS zooms the page into anything smaller.
- **Short screens** — Below 540 px of height nothing pins, so nothing can be cut off.
- **Bars and cloth** — Keep the header and bottom bar at 99% opacity. Behind a fully opaque bar, Chromium without a graphics card leaves a hole in the ribbon.
- **Smoothness** — The Earth and ribbons hold still while a sheet moves. A menu tapped before its code arrives opens as soon as it can.
- **Home screen** — src/app/manifest.ts and public/app let a phone install the site. Redraw the icons with scripts/app-icons.mjs.

## Homepage

- **Opening** — Search works from the first frame. The sun comes out from behind the Earth and the view flies over night lights to India. Cities rise, and short labels ask for work in eleven languages, one at a time. Scrolling brings morning and descends to Guwahati. Scrolling early speeds the film up.
- **Controls** — None on screen, by founder request. Drag or use arrow keys. With the globe focused, Home returns and Space pauses.
- **Six ways to work** — One ribbon is re-cut and re-dyed for each kind. Every name is a link.
- **Open now** — Up to six openings as rows.
- **Five answers** — Pay, hours, place, payday and cancelling, matched to an example listing. Job pages group their terms the same way.
- **Never pay to get work, Skill Passport, close** — The deposit rule on red cloth, an example record that fills as shifts are confirmed, and the ribbons folding back into the mark between the worker and employer entries.
- **Signed in** — One menu for the whole account, and a bottom bar on phones. Browsing pages keep the full width.

Imagery: [NASA GIBS](https://www.earthdata.nasa.gov/) Blue Marble and Black Marble, [Solar System Scope](https://www.solarsystemscope.com/textures/) clouds and sky under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [Natural Earth](https://www.naturalearthdata.com/) boundary. Footer relief from Terrain Tiles (SRTM, GMTED2010, ETOPO1). No external image or map service runs in the browser.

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
