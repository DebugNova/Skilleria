# Running Skilleria on Windows

Use this folder as the working copy. The original Desktop plan was read-only in the implementation session. Keep one current tree. A source archive omits dependencies, Git metadata, build output and local environment files.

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

Run `npm.cmd run test:hosted` for an anonymous read-only smoke test, then `npm.cmd run dev -- --hostname 127.0.0.1`. Without a configured catalog, the site explains how to retry. The development file is not loaded by production builds. Use a separate credential set for each environment. An empty APP_ENV or preview disables indexing. Only production with a validated HTTPS SITE_ORIGIN may emit public canonical links. Never configure a real production target for these tests.

## Reproduce checks

```powershell
node node_modules/playwright-core/cli.js install chromium webkit
npm.cmd run check
```

The aggregate command runs lint, strict type checking, unit tests, disposable database checks, production build, HTTP integration and browser checks. Optional CHROME_BIN and WEBKIT_BIN point to compatible Playwright executables. Browser tests run on loopback and override catalog configuration. CI is defined for Windows. Publication and remote CI execution require separate approval.

For an isolated database replay run `npm.cmd run test:db`. It creates a new database for each role, replays migrations in order, tests the unpopulated catalog, loads synthetic SQL from supabase/tests/fixture.sql and closes it. Never run that fixture on a hosted project. `npm.cmd run db:types` regenerates the local read-only model. Refresh hosted.types.ts using the Supabase type generator after a reviewed migration and compare it with the local model.

## Try the public site

Search for a role around GS Road, choose Part-time, reload, go back, switch language, and clear filters. Open the menu and city picker with the keyboard. Check Services, Freelance, Careers, Hire Talent, Help and Safety. The Skill Passport explanation is a preview. No real account, posting, application, payment or support intake is enabled. Try /not-a-page and /error. The health endpoint reports process liveness only. Use /api/v1/opportunities for catalog readiness.
