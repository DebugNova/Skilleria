# Running Skilleria on Windows

Open OneDrive/Desktop/skilleria in VS Code on the founders’ PC. The previous Documents path points to this same folder. Keep one current tree. A source archive omits dependencies, Git metadata, build output and local environment files.

## Start the local preview

Use Node 24.17.0 with npm 11.13.0. In PowerShell at the repository root run

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview:local
```

Open [the desktop site](http://127.0.0.1:3000). The preview runs a production build against a fresh in-memory PostgreSQL catalog with the anonymous role. It applies only tracked migrations, never test data. Stopping the server with Ctrl+C destroys this disposable database. No account or key is needed.

For a phone on the **same trusted private Wi-Fi**, stop the desktop server and use `npm.cmd run preview:local -- --lan`. Run `ipconfig` and open http:// followed by the PC’s private Wi-Fi IPv4 address and port 3000 on the phone. Stop the server when finished. Avoid shared networks and port forwarding. For a desktop-only test use browser device emulation.

If PowerShell blocks npm.ps1, use npm.cmd. If the port is occupied set `$env:PORT='3010'` and use that port. For a clean build keep only source and the lockfile in a new checkout, then repeat the commands. If package downloads fail check DNS and registry access. An existing complete npm cache also works with `npm.cmd ci --offline --no-audit --no-fund`. A build cannot be moved between Windows and Linux with node_modules intact.

## Hosted development

The only authorized target is **skilleria-dev**, Mumbai, under **skilleria**, on Free. The active workspace uses ignored .env.development.local with APP_ENV set to development, NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. In a fresh source export, copy .env.example to .env.development.local and populate these from the development project using a secure local editor. Only use the publishable key. Never use a personal access token, database password or secret key in the app.

Run `npm.cmd run test:hosted` for an anonymous read-only smoke test, then `npm.cmd run dev -- --hostname localhost`. Without a configured catalog, the site explains how to retry. The development file is not loaded by production builds. Use a separate credential set for each environment. An empty APP_ENV or preview disables indexing. Only production with a validated HTTPS SITE_ORIGIN may emit public canonical links. Never configure a real production target for these tests.

## Reproduce checks

```powershell
node node_modules/playwright-core/cli.js install chromium webkit firefox
npm.cmd run check
```

The aggregate command runs lint, strict type checking, unit tests, disposable database checks, production build, HTTP integration and browser checks. Optional CHROME_BIN and WEBKIT_BIN point to compatible Playwright executables. Browser tests run on loopback and override catalog configuration. CI is defined for Windows. The phase push runs CI. Publication needs separate approval.

For an isolated database replay run `npm.cmd run test:db`. It creates a new database for each role, replays migrations in order, tests the unpopulated catalog, loads synthetic SQL from supabase/tests/fixture.sql and closes it. Never run that fixture on a hosted project. `npm.cmd run db:types` regenerates the local read-only model. Refresh hosted.types.ts using the Supabase type generator after a reviewed migration and compare it with the local model.

## Try the public site

Search for a role around GS Road, choose Part-time, reload, go back, switch language, and clear filters. Open the menu and city picker with the keyboard. Check Services, Freelance, Careers, Hire Talent, Help and Safety. Accounts require hosted development configuration. The disposable public preview keeps posting and applications closed. Use connected development for Phase 3. Payments and public support intake remain closed. Try /not-a-page and /error. The health endpoint reports process liveness only. Use /api/v1/opportunities for catalog readiness.

## Try Phase 2

Use the hosted development configuration above at http://localhost:3000. The disposable catalog preview and production builds without APP_ENV=development keep accounts unavailable. The browser uses the publishable key and the current user's own Supabase session. Do not put server keys in browser variables.

1. Start at /join or /login. Use only approved development test inboxes. Open the verification or recovery email in the same browser for PKCE. For the default localhost redirect, the root forwards the authorization code to /auth/callback. Configure the exact callback URL before testing another origin. Check the sender restrictions before requesting a real message.
2. Accept the dev-1 test terms and notice, save skills, locality and availability on /dashboard and reload. Switch roles without creating a new identity. No CV is required. On /passport choose fields, save, preview, generate a link, check it privately, then revoke it and refresh. Print uses the full saved CV.
3. On /business create a synthetic team. Generate an invitation for another confirmed test account. Use the one-time link in a separate browser profile. Upload a synthetic plain-text authority letter, confirm authority and submit. After review, remove the recruiter and revisit the same team page from that session.
4. On /settings manage optional notices, email, MFA, export, consent withdrawal and closure. Closure is a retained request. Only use it on a disposable test account. On /notifications look for in-app delivery. No SMS, outbound marketing or external invitations run.
5. Only designated MFA staff can see /admin data. See [Supabase operations](supabase.md) for assignment rules.

CI runs tests/identity.mjs with actual PostgreSQL limited roles. tests/identity-browser.mjs uses separate contexts, a synthetic Auth transport and real migrations on disposable PGlite. It never calls hosted services. See [hosted evidence](phase-2-evidence.md) for the separate development exercise.

## Try Phase 3

Open the Desktop checkout containing package.json and src. Start the connected development site with `npm.cmd run dev -- --hostname localhost` and open [Find Work](http://localhost:3000/work), [Hire Talent](http://localhost:3000/hire) and [Careers](http://localhost:3000/careers). The homepage and board start empty. The work tools are available only with development configuration. The public build and disposable preview do not grant an identity.

1. Use authorized synthetic accounts in separate browser profiles. Follow Phase 2 to approve a test business with a separate designated reviewer using MFA. No standing credentials, sample accounts or reviewer grants ship with the project.
2. On /hire create a gig. Enter future dates in India time. Set a deadline before the start, select seats and write cancellation rules. Save, preview and submit. A nonmember reviewer opens /admin and approves with a reason.
3. Open /work. Choose filters, save the search and open the detail. Apply without a CV. /careers lets you opt in to discovery, select a portfolio or manage CVs. Select any permitted proof on the next application. View /saved, /applications, /schedule, /inbox and /notifications.
4. The hiring team can offer, shortlist or invite to interview. A reserve waits for a new offer and must accept. During a shift the team creates a five-minute code, the worker signs in and checks out, and both confirm minutes. Correct errors before both confirmations. Try reporting a direct wage and disputing it. Staff claim exceptions in /admin.
5. For a salaried role use a weekday start, monthly pay and a ceiling. Compare versions, accept and confirm hire. Part-time uses digits 1 through 7 for Monday through Sunday, with one optional skipped date. A skilled contract uses daily occurrences and an exact Passport certificate claim.

For a repeatable demonstration without an account or email, run `npm.cmd run build` followed by `node tests/work-browser.mjs`. The automated Chromium and WebKit contexts use synthetic Auth transport and actual PostgreSQL migrations. `node tests/work.mjs` covers attendance, privacy, negative cases and transitions. See [development evidence](phase-3-evidence.md) for separate concurrent HTTPS checks. Never point local test fixtures at hosted data.

## Try Phase 4

Use connected development with separate authorized synthetic sessions. The anonymous development boards start empty after cleanup. For a self-contained demonstration without hosted credentials run `npm.cmd run build`, then `node tests/commission-browser.mjs`. This exercises actual local PostgreSQL in two browser engines. It writes synthetic screenshots under ignored test-results. Run `node tests/commissions.mjs` for competing offers, overlap denial, limited roles and additional terminal outcomes.

1. Open /provider as each of two different providers. List cleaning in Dispur, covering the visit plus travel each way. Enter the price basis and synthetic training. A distinct designated reviewer checks each listing on /admin.
2. On /services filter for Dispur and cleaning. Choose both providers. Enter a request with a separate synthetic address and optional room image. Set acceptance before the visit. Open My activity on each side. Providers send separate quotes with an expiry no later than the request cutoff. Compare the totals and select one.
3. The selected provider confirms on /provider. Try a time change or extra with the other party's approval. Mark arrival from 30 minutes before the visit, submit completion evidence and have the customer confirm. Request again for new terms.
4. On /freelance save a design brief and send it for review. A separate reviewer opens it. Two freelancers can propose their own price breakdowns. Put the proposal expiry before the first due date and both milestones within the brief deadline. Keep each rate positive and the sum equal to the total. Agree on a revision limit of at least one to try a correction.
5. Shortlist, discuss and accept one proposal. From My activity the freelancer starts the first milestone and submits a test text file. Ask for a revision, submit again and compare both private versions before approval. Dispute the second delivery with a reason. Try the conversation, attachment preview, unread marker and block controls. Blocking stops future contact and access to shared files. Preserve the agreement for review.

Use rupees in forms and IST for all dates. No payment, refund or real service is available. See [development evidence](phase-4-evidence.md).

## Try Phase 5

Start connected development with `npm.cmd run dev -- --hostname localhost`. Use only approved synthetic accounts in separate browser profiles. There are no permanent test users or staff.

1. Open [Billing](http://localhost:3000/billing) as a verified team owner. Review the ₹499 test price, limits and terms. Consent, create an order, reload and cancel it. A pending order grants nothing. A buyer can also inspect the total for a completed service or freelance project. Real checkout and funded milestones are unavailable.
2. Go to [Support & reviews](http://localhost:3000/contact). Open a test case and add a plain-text note. Try the shift dispute action for a wage issue. Review completed work, reply to a review or challenge it. Use [Settings](http://localhost:3000/settings) to disable in-app updates.
3. A designated MFA reviewer or lead can open [Admin](http://localhost:3000/admin), claim a case, record a decision and close it. Unsafe work and harassment go directly to leads. Use a second independent reviewer for an appeal. Approval of a refund requires two authorized finance staff. No action issues a real payment.

For repeatable drills without hosted accounts run `node tests/commerce.mjs` for the synthetic payment and appeal trace and `node tests/work.mjs` for a wage dispute. After `npm.cmd run build`, run `node tests/commerce-browser.mjs` for the Chromium and WebKit demonstrations. [Test evidence](phase-5-evidence.md) distinguishes these drills from partner verification.

## Try Phase 6

Use a fresh checkout and the three Playwright engines above. Stop your own development server before replacing its dependencies. The clean check can run independently in a new checkout.

```powershell
npm.cmd ci --no-audit --no-fund
npm.cmd run check
npm.cmd run test:lab
npm.cmd run preview:local
```

Inspect the homepage, Help, Safety and the three footer notices on a phone and desktop. Preview disallows crawling and returns 404 for /sitemap.xml. The integration suite uses a reserved example origin to test the production-only sitemap and public link cards. To try containment locally, stop preview, set `$env:MAINTENANCE='1'` and restart preview. Expect 503 except on /api/health and static assets. Stop it, set `$env:MAINTENANCE='0'` and restart to recover.

`npm.cmd run test:mobile` checks the phone frame on 11 screen shapes in three engines. Set ENGINE and PART (layout, menus or account) to run parts side by side.

After a build, `npm.cmd run test:release` checks links, screenshots and catalog bursts. `node tests/work-browser.mjs` starts with a public gig, returns from sign-in and exercises all hiring categories. Run `node tests/work.mjs` for attendance and wage evidence. Use `node tests/commission-browser.mjs` for booking and freelance journeys. `node tests/commerce.mjs` covers restore, mismatch containment and urgent alerts. The harnesses close their local servers and disposable databases. Keep test-results private.

### Independent PostgreSQL connections

This optional Windows drill runs entirely on loopback using temporary tools outside the application. The drill creates its own short-lived cluster and selects an unused port. No existing database, connection string, hosted setup or application credentials are needed. Use a fresh shell without inherited PG settings.

```powershell
$tools = Join-Path $env:TEMP ('skilleria-tools-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $tools
npm.cmd install --prefix $tools --ignore-scripts --no-fund --save-exact @embedded-postgres/windows-x64@18.7.0-beta.19 pg@8.23.1
node tests/postgres-load.mjs $tools
```

The test removes the ephemeral cluster after stopping it. The tool directory can be reused. The two development thresholds are zero unexpected errors and p95 below two seconds, with exactly three seats, distinct shifts and confirmations at both 8 and 24 requests. Run the lab on an otherwise idle machine separately from the CI checks.

### Hosted smoke checks

`npm.cmd run test:hosted` calls the SDK and an independent raw HTTP client with the existing Mumbai development configuration. Both checks are anonymous. The optional `tests/second-client.mjs --sessions` drill needs two isolated, freshly confirmed development-only test identities without accounts, supplied as an array of email and password objects through protected standard input. Do not put inputs in commands, files or logs. Follow [development operations](supabase.md) for provisioning, sign-out verification and cleanup. Use no real inboxes.
