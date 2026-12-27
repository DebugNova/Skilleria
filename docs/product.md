# Product scope and traceability

[Project](../README.md) / [Experience](experience.md) / [QA](qa.md)

The source is *Skilleria Complete Business & Product Blueprint*, v1.0, 24 December 2026, 15 pages. This guide turns it into a buildable web scope. The founder-confirmed spelling and budgets are in [Decisions](../DECISIONS.md). Prices, staffing and the implementation sequence are planning choices.

## What success looks like

A first-time worker without a degree can accept a clearly priced shift, complete it, confirm payment and later include that evidence when applying for a permanent job. A business can request a replacement without reopening every vacancy. A household can choose a provider without disclosing an address to everyone. A freelancer can contest a rejected deliverable using the exact agreed version.

| Category | Required terms beyond title, duties, eligibility, responsible party and location | Successful outcome | Phase |
|---|---|---|---|
| Gig | Start, end, seats, breaks, rate, travel, pay date and cancellation cutoff | Hours confirmed and payment status visible | 3 |
| Part-time | Days, weekly hours, shift exceptions, start and end rules, pay cycle | Accepted schedule, then tracked occurrences | 3 |
| Full-time | Salary range, workplace, start, experience, probation, benefits and pay cycle | Versioned offer accepted and hire confirmed | 3 |
| Skilled contract | Scope, dates, required certification, safety, supervisor and payment basis | Contract completion or agreed renewal | 3 |
| Local service | Area, time window, visit fee, quote basis, materials and exclusions | Agreed work delivered and settlement recorded | 4–5 |
| Freelance | Remote rules, currency, deadline, ownership, revisions and milestone amounts | Versioned work approved and milestones settled | 4–5 |

All categories support cancellations, issues and appropriate evidence. A successful application is not a completed job. Track those outcomes separately.

## One account, several intentions

| Who | What the website must support | Evidence |
|---|---|---|
| Guest | Browse published inventory, compare terms, choose language and return to the same intent after login | Q1, Q2 |
| Worker or professional | Apply, accept, withdraw, attend, track pay, edit and share proof, appeal inaccuracies | Q2, Q3, Q5 |
| Business owner or recruiter | Verify organization, invite teammates, publish, search opt-in candidates, interview, offer, close, buy tools | Q2, Q3, Q5 |
| Customer | Request service, compare quotes, book, reschedule, pay, review and dispute | Q4, Q5 |
| Provider | Define area, price, credentials and availability, quote, deliver, reconcile and accept repeat bookings | Q2, Q4, Q5 |
| Client or freelancer | Brief, propose, agree terms, exchange versions, sign off and track payment | Q4, Q5 |
| Reviewer, support, finance or administrator | Resolve only assigned work, record reasons and expose audit history to authorized reviewers | Q2–Q6 |

## Blueprint cross-check

| PDF pages | Commitment preserved | Delivery location |
|---|---|---|
| 1–3 | Broad inclusion, one identity, separate role journeys, no job guarantee | P1–2 navigation, P3–5 outcomes |
| 4 | Six distinct types, structured terms | Category table above and P3–4 editors |
| 5–6 | Five destinations, three product names, progressive onboarding and Skill Passport | [Experience](experience.md), P2–4 |
| 7 | Competitor learning and differentiation | [Pilot interviews](pilot.md) and work-record experiment |
| 8 | Employer tools, success fees, service and freelance fees, business plans, optional tools | [Commercial controls](operations.md), P5. Enable only approved pricing |
| 9 | Verification, safety, payments, privacy, escalation and staffing | P2 onboarding, P3–4 reports, P5 cases, P6 readiness |
| 10 | Responsive web, modular application and admin tools | [Architecture](architecture.md) and [Supabase](supabase.md) |
| 11 | Guwahati → Assam → Northeast → India | Configurable markets from P1, gated expansion after P6 |
| 12 | Fill, response, conversion, disputes, retention and contribution | [Metric dictionary](pilot.md) and P6 dashboard |
| 13 | Fraud, sparse demand, cost, quality, classification and misuse | [Operations](operations.md), [release](release.md) |
| 14 | Research, pilot, build, test and expansion | Six delivery phases replace the illustrative calendar. Fieldwork runs alongside the website. |
| 15 | Long-term breadth, evidence before expansion | [Status](../STATUS.md), release record and decision log |

## Scope boundary

Skilleria Work covers employment. Skilleria Services covers local bookings. Skilleria Careers holds the professional record. Freelance has its own workflow. These share identity and support. Native apps, proprietary wallets, an AI ranking engine, nationwide operations and a social feed are outside this website release. A new requested feature gets a phase, owner, measurable outcome, cost check and test before implementation.

## Phase 6 route and evidence audit · 27 December 2026

The traceability table above is the project source for this audit. The original PDF is absent from the checkout. [Q6 results](phase-6-evidence.md) describe development exercises. All six categories are closed in the [release record](release.md). Test filenames below are under tests/.

| Journey and actor | Development route and test | Remaining launch boundary |
|---|---|---|
| Guest | /, /work, /services, /freelance and /login with return to job. browser.mjs, work-browser.mjs, integration.test.mjs | Empty public catalog. No publication or public sign-in. |
| Worker, gig | /work/{uuid}, /applications, /schedule, /passport and /contact. work-browser.mjs, work.mjs and identity.mjs | Evidence follows confirmation. Direct wage disputes need staff. |
| Part-time worker | /work, /hire, /schedule. work.mjs and work-browser.mjs verify recurring hours and an exception | Review real schedules and wage cycle. |
| Professional, full-time | /careers, /passport, /applications. work.mjs and work-browser.mjs verify interview, offer and hire | No shift credit for hiring. Confirm offer policy. |
| Skilled contractor | /work, /schedule, /careers. work.mjs covers certificate matching, daily terms and completion | Self-declared credential. No automatic renewal. |
| Business owner and recruiter | /business, /hire, /billing. identity-browser.mjs, work-browser.mjs, commerce.mjs | Test team approval, opt-in candidates, offers, listing and seat limits. No paid plan. |
| Customer and service provider | /services, /provider, /bookings/{uuid}, /inbox. commission-browser.mjs, commissions.mjs | Controlled address, quotes, calendar and repeat request. Sandbox settlement open. |
| Client and freelancer | /freelance, /projects/{uuid}, /contracts/{uuid}, /billing. commission-browser.mjs, commissions.mjs, commerce.mjs | Versions and disputes verified. No escrow, live milestone settlement or staffed resolution. |
| Reviewer, support, finance, administrator | /admin, /contact and /notifications. identity.mjs, work.mjs, commissions.mjs, commerce-browser.mjs, commerce.mjs | Independent staff and MFA in tests. No live roster. |
| All account roles | /dashboard, /settings, /passport, /p/view. identity-browser.mjs, identity.mjs, second-client.mjs | Consent, sharing, upload, export and revocation tested. Policy and retention review pending. |

| Blueprint pages | Evidence and exception |
|---|---|
| 1–3 | Public guidance, role switching and a free application without a CV. No work guarantee. Q1–3. |
| 4 | Six journeys above. Terms and state checks in work.mjs and commissions.mjs. |
| 5–6 | Work, Hire, Services, Freelance and Careers destinations. Q2 consent and revocable Skill Passport. |
| 7 | Private work record and selected proof tested. No competitor field study or interview result claimed. |
| 8 | Q5 employer tools, billing and consented test amounts. Promotion, success fees, real subscriptions and provider charges disabled. |
| 9 | Q2–5 staff factor, verification, report, appeal, protected files and two-person approvals. Policy reviews and staffing open. |
| 10 | Three engines, production build, v1 contracts, role denial and /admin. See [application handoff](app-handoff.md). |
| 11 | Catalog RLS and publication switches in scripts/database.mjs. Guwahati only, no expansion. |
| 12 | /admin workload, /hire outcomes and scripts/pilot.mjs private report. pilot.test.mjs covers known cohorts. No live feed. |
| 13 | Case, payment, recovery and cost controls. See release.md and operations.md. Independent sign-offs open. |
| 14 | Phases and synthetic drills documented. Field recruitment and rollout await approval. |
| 15 | Both founders review observed demand, economics and support before expansion or app investment. No live evidence yet. |
