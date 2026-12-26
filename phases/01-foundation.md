# Phase 01 · Foundation and responsive website

[Project](../README.md) / [Status](../STATUS.md) / [Build prompts](../prompt.md)

**Founder outcome** — Show the founders a real, navigable Guwahati website with a tested development database behind it.

Read [decisions](../DECISIONS.md), [experience](../docs/experience.md), [architecture](../docs/architecture.md) and the [Supabase runbook](../docs/supabase.md). Start from the actual folder, even if only Markdown exists.

## Implementation checklist

### 1. Prepare the workspace

- [x] Inventory files, tools and package managers. Preserve all planning files. Initialize local version control if absent and authorized. Never publish a remote by default.
- [x] Scaffold in a clean temporary directory if the generator insists on an empty target. Merge reviewed files into this root. Pin the runtime and dependencies, add a lockfile, ignore secrets and build products, and document a clean install.
- [x] Configure strict types, lint, unit tests, browser tests and automated build checks. Add a safe environment template with **names only**. Create install and troubleshooting notes for Windows.

### 2. Build the public experience

- [x] Create a text wordmark, colour, type, spacing, focus and motion tokens. Add accessible buttons, forms, cards, filters, dialogs, skeletons and alerts. Verify long Assamese and Hindi labels.
- [x] Implement home, Find Work, Hire Talent, Careers, Services, Freelance, help, unavailable, error and missing-page routes. Use a shared city selector, language switch, skip link and responsive navigation.
- [x] Give the home search working URL parameters, back navigation and clear filters. Query published records through a safe read model. Until inventory exists, show an honest empty state. Keep example content isolated in development.
- [x] Add per-page titles, descriptions, canonical origin handling and no-index for private and preview environments. Add health reporting without configuration details.

### 3. Establish Supabase

- [x] Inspect MCP capabilities and organization. Select or create one fresh development target as authorized. Distinguish local, hosted development, preview and production configurations.
- [x] Check in the first migration covering supported markets, localities, category definitions and publication settings. Seed Guwahati and six category types. Start with a limited published catalog. Keep write access server-controlled.
- [x] Create request-scoped clients, shared error handling, database types, policy tests and a reproducible reset for **disposable local data only**. Reapply from zero locally and compare hosted development history.
- [x] Add development fixtures and a documented way to remove them safely from disposable environments. Do not seed real names or contacts.

### 4. Demonstrate it

Open the homepage on phone and desktop, switch language, search Guwahati, reload a filtered URL, clear it and demonstrate a safe response when the backend is unreachable. Show an anonymous catalog read and a denied write.

## Exit gate

- [x] Pass group **Q1** and the shared checks in the [acceptance suite](../docs/qa.md). Rerun earlier tests affected by these changes.
- [x] A clean checkout runs from documented steps. The founder sees navigation and working search states. Hosted development is verified, initial migration history matches, and anonymous writes fail. If MCP is missing, implement all independent work and explicitly leave the hosted checks open.
- [x] Update [STATUS.md](../STATUS.md) with evidence and [DECISIONS.md](../DECISIONS.md) with any change. Report remaining risks.

See [Phase 1 test evidence](../docs/phase-1-evidence.md) for Q1 results, the hosted HTTP follow-up and device limitations.

Next after verification — [Phase 02](02-identity.md).
