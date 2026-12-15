# A simpler home for the implementation director

**Shipped in v1.18.53 as phase 1 only.** Alexander approved the layout, then cut the Dock API: PIMSY has no Dock API access. Phase 2 is dropped. The panel reads the morning scrape. There is no `DOCK_API_KEY` dependency in this change. No schema change.

The notes below are the audit that led to that page. The product behavior is the release note in `src/lib/version.ts`. The mock uses sample clinics and “Specialist A/B/C”. Those are not live sites or staff. Nothing in the product was deleted.

PATH today is version **1.18.51**. A director (OWNER, ADMIN, or MANAGER) signs in and lands on Prism Overview at `/management`, because `staffHomeHref` sends portfolio roles there while `PATH_ARCHIVED_MODULES` is off. That flag is off unless it is set to `1`, `true`, `yes`, or `on`. This audit uses that default. The live App Service setting was not read. If the flag is on in production, the sidebar is the longer list in the last section of the click audit.

Alexander’s three jobs each get one place:

| Job | Place | Clicks from sign-in |
| --- | --- | --- |
| See each person’s sites, with phase, go-live, days left, status, and handoff | **My sites** (the home page) | 0. One more click filters to one person. |
| Add a possible new site | **New sites** | 1 to open it, 1 to press Add site |
| See what Dock knows about one site | The panel on that row | 1 |

Sidebar for a director: **My sites**, **New sites**, **Settings**. Three items. The Prism tab bar goes away for this home. Old pages stay at their URLs and are linked from Settings.

## A. Click audit

A click is a sidebar link, a Prism tab, a filter change, a row open, or a submit. Typing is not a click. Scrolling is not a click. Choosing a person in a dropdown is one click. The count starts after sign-in, on the page `staffHomeHref` opens.

### What the menu is today

`src/lib/staff-sidebar.ts` builds three groups. Roster (`/management/engagements`) is in `PRISM_NAV` (`src/lib/area-nav.ts`) and is also in `SIDEBAR_HIDDEN_HREFS`, so the sidebar never lists it. The Prism tab bar (`src/components/prism-nav.tsx`) lists it. Forecast+ (`/management/engagements/new`) is inserted in the sidebar next to Forecast and is not a Prism tab.

With archives off, a director sees **8 sidebar links**:

- Data analytics: Overview, Forecast, Forecast+, Team capacity, Team, Analysis, Dock delivery
- PATH settings: Settings

The same visit also shows **7 Prism tabs**: Overview, Forecast, Team capacity, Team, Roster, Analysis, Dock delivery.

Overview, Forecast, Team capacity, Team, Analysis, and Dock delivery appear twice. Roster is only a tab. Forecast+ is only a sidebar link. Executive and Weekly meeting are already hidden with the archive flag (`/management/executive`, `/management/weekly`).

### Job 1. Who has which site, and where it stands

Wanted on one scan: person, site, phase, go-live, days left, status, handoff.

No page has all of that.

**Team capacity is the closest. 1 click.**

1. Land on Overview (`/management`). It does not list the book. It shows up to eight trend charts, a hire banner, six stats, a load chart, team headroom cards, go-lives for the next 14 days (this list does include days until), kickoffs, slipped sites, and pipeline.
2. Click **Team capacity** (`/management/capacity`), in the sidebar or the tab bar.

On that page the sites sit on cards under each specialist (`CapacitySiteRow` in `src/components/capacity-site-rows.tsx`). A row shows the site code, “Go-live Mon D” (`capacityGoLiveLabel`, no year and no day count), a phase menu, hours per week, and sometimes a slip, a split percent, and a badge. The clinic name is only a tooltip. Phase labels are Kickoff, Discovery, Config, Training, Pre Go-Live, Complete. An unrecorded phase is shown in italics as a model guess and is not saved until someone picks one. Handoff date and a days-left number are not on the card.

The same page then repeats the capacity story: four stats, a load chart, a week-by-person hours table, an over-capacity banner, and a second person table (projects, open tasks, overdue, utilization). There is no “show only this person” filter.

**Roster is the list people expect. 1 click, and phase is missing.**

1. Click **Roster** in the Prism tabs. It is not in the sidebar, so looking at the sidebar does not find it.
2. Optional: change **Owner** to one person. That is another click, and it has to be repeated for each person. The table is not grouped.

`EngagementRosterTable` has 12 columns: Acronym, Customer, Owner(s), Users, Locs, Complexity, Est. hrs, Kickoff, Initial GL, Current GL, Status, Slip days. Above that, RosterBoard draws stage chips (Active, Handed off, All) and a status chip row. `currentPhase` is on the row and is not rendered. Days left is not a column. Handoff is a small line under status only after the handoff date has arrived (`rosterHandedOffLabel`), not a column for an upcoming handoff.

Clicking the customer name opens `/projects/{id}`. With archives off that is `ReadOnlyCustomerProfile`: status, customer status, lead, co-lead, third specialist, kickoff, go-live, handoff if one is stored, then co-lead and handoff forms, customer details, and slips. Phase is still not there.

So the six facts take two pages and still omit days left and an upcoming handoff. Best case for “person + phase + go-live” is **1 click**, then a scan of dense cards.

### Job 2. Forecast, and Add client

**2 clicks, after a long scroll.**

1. Click **Forecast** (`/management/forecast`).
2. Click **Add client**.

The form is `ForecastAddClientForm` (v1.18.51): site code, customer name, then Add client. It sits under a hire banner, five stats, a headroom chart, a week-by-person hours table, and team-load cards. Below the form are the calendar table, analysis exclusions, and the Forecast+ weight sheet. Saving a new acronym redirects to the Roster search (`/management/engagements?q=…`). Saving one that already exists opens the engagement editor.

**Forecast+ is a second door to the same idea.** Sidebar only, `/management/engagements/new`. One click opens a scoping form: acronym, customer, HubSpot deal URL, status, kickoff, current go-live, custom hours, note, users, locations, form pages, trainings per week, service lines, a suggested lead, then **Add to roster**. That is the estimator, not the daily “add a name” button.

### Job 3. Dock, for one site

**2 clicks, on a different list.**

1. Click **Dock delivery** (`/management/dock-delivery`).
2. Click the site row to expand it.

The page is a read of the latest morning scrape (`scripts/dock/README.md`, view `https://pimsyehr.dock.us/spaces/views/WFEopP9nDBAC`). It shows six stats (sites, late tasks, threads, waiting on PIMSY, waiting on the customer, as of), sort chips, then one row per site code. Expanding a row shows threads. PATH does not log in to Dock for this page. The site profile has no Dock section. With day-to-day off, the rows do not link to the PATH site (`linkProjects` follows `dayToDayEnabled()`).

To look at a site on the roster and then see its Dock threads, he leaves that page, opens Dock delivery, and finds the code again.

### Clutter

Duplicate destinations:

- Sidebar and Prism tabs both list Overview, Forecast, Team capacity, Team, Analysis, and Dock delivery.
- The load-vs-capacity chart is on Overview, Forecast, and Team capacity.
- Team hour cards are on Overview and Forecast. Team capacity has those cards and a second workload table.
- Two ways to add a site: Forecast’s Add client, and Forecast+.
- Three names for a home, in code: Portfolio (`/reports`), Implementation Dashboard (`/admin`), and Prism Overview (`/management`). The first two are archived by default. The labels are still why the menu feels crowded when the flag is on.

On the pages he would use for these jobs, the extra pieces are:

- Overview: eight trend charts, hire math, pipeline, kickoffs, slips.
- Roster columns he did not ask for: Users, Locs, Complexity, Est. hrs, Kickoff, Initial GL, Slip days, plus stage chips and status chips.
- Forecast: the hour grid, headroom, hire banner, exclusions, and the weight sheet, all above or below a two-field form.
- Team capacity: hours, slips, utilization, and a model phase that looks like a saved phase.
- Dock delivery: a department scoreboard, separate from the site he was reading.
- Team (`/management/team`) and Analysis (`/management/analysis`) are not on the path for these three jobs. Team edits hours and “can lead”. Analysis is history (on-time, slips, forecast vs actual).

If archives and day-to-day are both on, the sidebar grows to **22 links**: Dashboard, My work, Inbox, Projects, Customers, Waiting on, Portfolio, Implementation Dashboard, Overview, Executive, Weekly meeting, Forecast, Forecast+, Team capacity, Team, Analysis, Dock delivery, Templates, File library, Learning Center, What’s new, Settings. Prism tabs add Roster and show Executive and Weekly meeting. That is the busy menu. The default build already hides most of it, and the Prism half that remains is still two menus for one job.

## B. The simpler design

Plain words. The stored phase keys stay as they are. The screen says Setup for `config`, Almost live for `pregolive`, and Done for `complete`. Status says On track, Stuck, Not started, and Special. “Prism”, “engagement”, “roster”, “WIP”, “headroom”, and “slip” are not on this home.

**My sites** replaces Overview as the director’s landing page. `staffHomeHref` for OWNER, ADMIN, and MANAGER points here. One filter, **Show: Everyone**, lists people as group headings (“Specialist A · 3 sites”), not as a column. The table is six columns: Site (name, code underneath), Phase, Go-live, Days left, Status, Handoff. Days left is a number from today in America/Chicago. A past go-live says “14 late”. An empty handoff is a dash. A missing phase says “Not set”, including when the capacity page would only be guessing.

Click a row. A panel opens on the same page: who, phase, go-live, days left, status, handoff, then **From Dock**. No second navigation.

**New sites** is the Forecast job, with the form at the top: site code, customer name, **Add site**. It keeps the v1.18.51 save (one engagement, same code is not added twice, pipeline stays off the hour math). Under the form, a short list of sites that are not started yet. One text link, “Need a date first? Estimate a go-live.”, opens the existing Forecast+ page. Forecast+ is not a sidebar item.

**From Dock**, on the panel, four lines and a link:

- Tasks done (Dock `taskProgress`)
- Customer last opened (Dock `lastContactView`)
- Late tasks (the morning snapshot PATH already stores, until the API can fill it)
- Open in Dock (`workspaceUrl`)

Views, time spent, thread sorts, and the department totals stay off this panel.

**Sidebar.** My sites, New sites, Settings. Capacity viewers still see only Team capacity. Other staff are unchanged.

**Hidden, not deleted.** These stay at the same URLs and are listed under Settings as other tools: Prism Overview, Forecast charts, Forecast+, Team capacity, Team, Roster, Analysis, Dock delivery, and (when archives are on) Dashboard, My work, Inbox, Projects, Customers, Waiting on, Portfolio, Implementation Dashboard, Executive, Weekly meeting, Templates, File library, Learning Center, and What’s new.

### Mock

Open `docs/proposals/director-my-sites/mock.html`. Sample data, as of Dec 15, 2026. `?view=sites`, `?person=Specialist%20A`, `?open=north`, `?view=new`.

Screenshots:

- `docs/proposals/director-my-sites/my-sites.png` — everyone, six columns, grouped by person
- `docs/proposals/director-my-sites/one-person.png` — one person, one click of the filter
- `docs/proposals/director-my-sites/dock-panel.png` — the site panel
- `docs/proposals/director-my-sites/new-sites.png` — the add form at the top

## C. Dock

### What PATH already does

There is no live per-site Dock panel.

| Piece | What it does | Writes PATH tasks? |
| --- | --- | --- |
| Dock delivery (`/management/dock-delivery`, migration `0030`) | Stores a scrape of one Dock view: site code, owners, target and actual end, overdue count, waiting-on counts, open threads. Matched at read time to `projects.crmAcronym`, then `projects.code`. | No |
| `POST /api/internal/dock-delivery/ingest` | Accepts that JSON with `Authorization: Bearer $DOCK_DELIVERY_INGEST_SECRET`. | No |
| `scripts/dock/scrape-implementation-wip.ts` | Reads a signed-in browser. PATH App Service does not log in. | No |
| `npm run db:import:dock-logos` | `GET https://api.dock.us/v1/accounts` and `/v1/workspaces` with `Authorization: Bearer $DOCK_API_KEY`. Copies a logo URL onto a customer. Match is an acronym custom field or a short name, then PATH `crmAcronym` / `prismClientId` / short `crmKey`. | No |
| `npm run db:import:dock-wip` | Older importer that creates projects. The Dock delivery readme says not to use it for the dashboard. | Yes |

`projects` has `crmAcronym`. It does not have a Dock workspace id column. A Prism dump field named `dockWorkspaceId` is parsed in `src/lib/prism-dump.ts` and is not a PATH column.

The public API was not called from this workspace. Findings below are from Dock’s docs, fetched Dec 15, 2026.

### Auth

- Base URL `https://api.dock.us`. HTTPS only. Docs: https://developers.dock.us/api-reference/introduction
- Header `Authorization: Bearer <secret key>`.
- An account admin creates the key at **Settings → API → Create new secret key**. It is shown once. Docs: https://developers.dock.us/api-reference/tokens
- That page says a secret key can perform any API request by default, so it stays in server configuration (PATH already uses `DOCK_API_KEY` this way for logos). It must not be sent to the browser.
- Read endpoints used here document the scope `workspaces:read`.
- If `properties` is omitted, a resource returns only `id`, `object`, and `url`. Every field below has to be requested by name.

### What the docs actually return

Workspaces, `GET /v1/workspaces`, scope `workspaces:read`, 120 requests per minute. Docs: https://developers.dock.us/api-reference/endpoint/workspaces/retrieve-a-list-of-workspaces

Useful fields when requested: `name`, `workspaceUrl`, `templateId`, `startDate`, `targetEndDate`, `actualEndDate`, `taskProgress` (percent complete, a string such as `"50.00"`), `lastContactView` (when a contact last viewed the workspace, or null), `updatedAt`, `contactsCount`, `customFields` (name, variable name, value), and the same custom fields on `account`. Filters are `accountId` and `templateId`. Page size max 100. Playbooks are not in this list.

People on a workspace, `GET /v1/workspace-users`, filter `workspaceId`, fields include `role` and `user.name` / `user.email`. Docs: https://developers.dock.us/api-reference/endpoint/workspace-users/retrieve-a-list-of-workspace-users

The docs describe `contactsCount`. This pass did not find a separate “list contacts” resource. The panel does not need a contact directory.

Tasks, `GET /v1/workspace-plan-tasks`, filters `workspaceId`, `workspacePlanId`, `templatePlanTaskId`. Request `title`, `status`, `dueDate`, `completedAt`, `isInternal`, `updatedAt`. `status` is `Completed` when done, otherwise the plan’s own status name. Docs: https://developers.dock.us/api-reference/endpoint/workspace-plan-tasks/retrieve-a-list-of-workspace-plan-tasks

Comments on one task, `GET /v1/workspace-plan-tasks/{id}/comments`, with `filters[createdAfter]` for a sync. Docs: https://developers.dock.us/api-reference/endpoint/workspace-plan-tasks/retrieve-a-list-of-workspace-plan-task-comments

Activity feed, `GET /v1/workspaces/events`, 60 requests per minute shared with the other analytics routes. Cursor paging, `filters[updatedAfter]`, `filters[workspaceId]` (up to 100 ids), `filters[type]` (a prefix such as `workspace.plan.task.*` is documented). Events carry ids and names. The analytics guide says to fetch comment, message, and form content from each object’s own endpoint. Docs: https://developers.dock.us/api-reference/workspace-analytics and https://developers.dock.us/api-reference/endpoint/workspace-analytics/retrieve-workspace-events

This pass did **not** find a published milestones resource, and did **not** find a published “list messages” or “retrieve a message” page. Dock’s data model describes a workspace plan and plan tasks, plus workspace start / target end / actual end. https://developers.dock.us/data-model

The current “waiting on PIMSY / waiting on the customer” split and the open-thread list come from the browser scrape, not from an endpoint cited above. Phase 2 should not promise that split from the API until an endpoint for it is confirmed. Late-task counts can keep coming from the morning scrape.

Rate limits: https://developers.dock.us/api-reference/rate-limits

- 120 per minute for the workspace and task reads.
- 60 per minute for analytics and events.
- 210 per minute combined, per company.
- A `429` includes `Retry-After`.

### Webhooks

An account admin creates one at **Settings → Webhooks**, then a subscription. The target must be public HTTPS on port 443, a hostname rather than an IP, and must accept POST. Docs: https://developers.dock.us/webhooks/introduction and https://developers.dock.us/webhooks/create-subscription

Event names that match this panel (https://developers.dock.us/webhooks/event-types):

- `workspace.plan.task.created`
- `workspace.plan.task.status.changed`
- `workspace.plan.task.completed`
- `workspace.plan.task.uncompleted`
- `workspace.plan.task.deleted`
- `workspace.plan.task.due_date.changed` (sample payload on the event-types page)
- `workspace.message.created`
- `workspace.comment.created`

Payloads identify the workspace, account, and user. They are not a full task list. The events guide also says events show up about two minutes after they happen, and a deleted event is not reported.

### How a PATH site would match a Dock workspace

1. Prefer a saved Dock workspace id, once PATH has one. That needs a new nullable column on `projects`. Empty until a match is confirmed.
2. Else the same acronym match the logo import already uses: a Dock account or workspace custom field whose name is acronym, CRM acronym, CRM key, site code, or client id, compared with PATH `crmAcronym`, then `prismClientId`, then a short `crmKey`.
3. Else the Dock delivery rule: `crmAcronym`, then `projects.code`.
4. If several workspaces share a code, keep the one from the implementation template and skip the ones the scrape already skips (actual end on or before today, DRAFT Impl, test workspaces, RCM-only). Do not create a PATH engagement from a Dock workspace in this phase. The older WIP importer is the wrong tool.

Show “No Dock site matched yet” when nothing hits. Do not guess from a partial name.

### What sync should look like

A **scheduled pull**, once each weekday morning, in the same Chicago window as today’s ingest (about 08:15). One job:

1. Page `GET /v1/workspaces` with the fields above.
2. Match to engagements. Store the workspace id on the first confident match.
3. For matched workspaces only, page `GET /v1/workspace-plan-tasks?filters[workspaceId]=…` and keep a short summary: percent from `taskProgress`, count of tasks whose status is not `Completed` and whose `dueDate` is before today (that is the API stand-in for “late”), and `lastContactView`.
4. Write a small snapshot the panel reads. The screen always says **as of** that time.

Webhooks are a later add, not the first feed. A missed POST would leave the panel stale, and the useful payload is still an id that PATH has to re-read. If a morning snapshot feels late, subscribe to the task status and completed events, verify the signature with the webhook secret, and refresh that one workspace. Keep the morning pull as the backfill. `GET /v1/workspaces/events` can rebuild history; it is the same feed, on the tighter 60-per-minute budget.

Phase 1 can already show late tasks and waiting-on counts from the scrape PATH stores today, on the new panel, with no new Dock credential. Phase 2 adds `taskProgress`, `lastContactView`, and `workspaceUrl` from the API.

## D. Phases

Phase 2 (a Dock API pull and webhooks) is **not** part of this work. Do not add it. The panel uses the scrape PATH already stores.

### Phase 1. The quiet home

Size: **small**. One UI pull request. No migration. No new Dock credential. No deploy in this proposal.

- New home for portfolio roles. Six-column table, grouped by person, days left, the row panel.
- New sites page: the existing Add client save, form at the top, list of not-started sites, one link to Forecast+.
- Sidebar cut to My sites, New sites, Settings. Other routes unchanged, linked from Settings.
- `staffHomeHref` for OWNER, ADMIN, and MANAGER points at My sites.
- Panel “From Dock” reads the latest `dock_delivery` snapshot for that acronym when one exists. Otherwise it says the morning file has no row for this site.
- Tests for the home link, grouping, days left, and the shorter sidebar.

Touched areas: `src/lib/staff-sidebar.ts`, `src/lib/day-to-day.ts`, a new page and table, a short Settings list, tests. The roster, forecast charts, capacity board, and Dock delivery page stay.

### Phase 2. The Dock feed

Size: **medium**. Larger than phase 1 because of a migration, a secret, matching rules, and rate limits. Still a feed into the panel, not a rewrite of PATH.

- Column for the Dock workspace id.
- Weekday job: list workspaces, match, store `taskProgress`, `lastContactView`, `workspaceUrl`, and a late-task count from plan tasks.
- Panel uses that snapshot and keeps the “as of” line.
- Keep the browser scrape for waiting-on and threads until an API for them is confirmed.
- Webhooks only after the pull is trusted.
- Do not create engagements from Dock, and do not write back to Dock.

Out of scope for both phases: deleting pages, changing customer portal, HubSpot writes, and replacing PATH’s recorded phase with a Dock field. Phase on My sites stays the phase someone recorded in PATH.
