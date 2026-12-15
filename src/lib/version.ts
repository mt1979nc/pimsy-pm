/**
 * Shown on the sign-in page and printed by START-HERE.bat, so it is possible to
 * tell at a glance which copy of the app is actually running.
 *
 * That mattered once already: a build in which no mutation saved anything
 * looked identical to a working one, because reads were fine. Nothing on screen
 * distinguished them.
 *
 * Bump this AND the "version" field in package.json together. Then add a
 * newest-first entry to RELEASE_NOTES — staff Update History (`/updates`)
 * reads that list. Do not invent a separate CMS.
 */
export const APP_VERSION = "1.18.57";

export type ReleaseNote = {
  version: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  summary: string;
  /** Optional bullets for the staff Update History page. */
  highlights?: string[];
};

/** One entry per release, newest first. Staff-only `/updates` is fed by this. */
export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: "1.18.57",
    date: "2026-12-15",
    summary: "The director gets a site alert when a site turns At risk, a go-live slips, or a handoff is due.",
    highlights: [
      "Five alerts: a site turns At risk or Needs attention (with the one-line reason, only on the change), go-live is 7 days away, a Dock thread has been waiting on PIMSY for more than 2 days, a go-live slip is saved, and a handoff is within 3 days or has passed on a site that is not handed off.",
      "The bell always shows them, with a link to the site. Email and Teams follow the person's alert settings. Email starts on for site status, slips, and handoff, and off for the 7-day and waiting-thread alerts.",
      "Recipients are the org setting Site alert recipients. Empty means directors, then owners and admins. Specialists are not included unless listed.",
      "Each alert is stored once per site per event. A waiting thread alerts at most once per site per day. The first time a status is seen is a baseline, not an alert. A thread with no posted date uses the first morning it appeared in the scrape.",
      "The daily check is POST /api/cron/site-alerts with Bearer CRON_SECRET, after the morning Dock ingest. A slip also alerts when it is saved. Migration 0042 adds the alert types and the three tracking tables. Nothing is deleted.",
    ],
  },
  {
    version: "1.18.56",
    date: "2026-12-15",
    summary: "My sites marks each site At risk, Needs attention, On track, or No Dock data from the morning scrape.",
    highlights: [
      "The status is computed when the page is read. It uses the latest Dock snapshot, matched by acronym the same way the Dock panel matches, plus PATH's go-live date. Nothing is stored.",
      "At risk: go-live has passed and the site is not handed off, or go-live is within 14 days and overdue tasks are greater than zero. Needs attention: overdue tasks, or a thread waiting on PIMSY. On track: Dock data and neither of those. No Dock data: no snapshot row. A past go-live is still At risk.",
      "A missing overdue count counts as zero and is left off the reason. The reason keeps only the parts that are known and not zero, such as 3 overdue, 2 waiting on us, and 9 days to go-live.",
      "Each person's card counts At risk and Needs attention sites. The page says Dock data as of the snapshot time in Central Time. The 14-day window is DOCK_AT_RISK_DAYS.",
      "No schema change. Team capacity, Forecast+, and the other pages stay.",
    ],
  },
  {
    version: "1.18.55",
    date: "2026-12-15",
    summary:
      "My sites shows each specialist's cards. New sites estimates scope with the same Forecast+ weights.",
    highlights: [
      "My sites keeps its address and sidebar item. The table is replaced by the Team capacity cards: the person, their sites, phase, go-live, and this week's load. Team capacity itself is unchanged under Settings → More.",
      "Dock on a site row opens Late tasks and Open in Dock from the morning scrape, or No Dock data yet. The site name still opens the profile.",
      "New sites adds the Forecast+ scope fields: users, locations, form pages, trainings per week, every service line (including Eating Disorder and Court Ordered), state compliance, minimal org structure, and Intake Assistant. Billing setup hours are always in the estimate, the same as Forecast+.",
      "Hours, days, and the suggested go-live update as the boxes change. Saving writes a Pipeline engagement on the Roster Active tab with the same scope Forecast+ stores. The same acronym is not added twice.",
      "No schema change. Forecast+ and the other pages stay.",
    ],
  },
  {
    version: "1.18.54",
    date: "2026-12-15",
    summary:
      "A scoped service key can read analytics, the roster, and slips, and can update site fields, slips, and comments. My sites stays the director home.",
    highlights: [
      "App Setting PATH_SERVICE_KEY_HASH is the sha256 of the raw key. The raw key is not stored. Send it as Authorization: Bearer or X-Path-Service-Key.",
      "Allowed routes are listed in docs/service-api.md. Every other route returns 403, including My sites and New sites. No deletes, and no user, role, settings, or auth admin.",
      "A normal sign-in still opens My sites. The service key does not change the sidebar. Site, slip, and comment writes refresh My sites and New sites.",
      "Writes audit actor service:grok-bot with the route, entity id, and changed fields. A service comment is tagged the same way and does not send email.",
      "Migration 0041 lets a service comment omit a user author. Nothing is deleted.",
      "scripts/db/create-readonly-role.sql creates the SELECT-only login path_readonly. Run it by hand. This release does not open the database or deploy by itself.",
    ],
  },
  {
    version: "1.18.53",
    date: "2026-12-15",
    summary:
      "Directors land on My sites: who has each site, its phase, go-live, days left, status, and handoff. The Dock panel reads the morning scrape only.",
    highlights: [
      "Owner, admin, and manager sign in to My sites. The sidebar is My sites, New sites, and Settings. Other roles keep their current home and menu.",
      "My sites groups active sites by person. Show filters to one person, including a co-lead. Six columns: Site, Phase, Go-live, Days left, Status, Handoff. Pipeline sites are on New sites. Handed-off sites stay on the Roster.",
      "New sites puts Add site at the top. It is the same save as Forecast Add client. Forecast, Forecast+, Team capacity, Team, Roster, Analysis, and Dock delivery stay at their current URLs under Settings → More.",
      "From Dock shows Late tasks when the morning scrape has a count, and Open in Dock when a thread has a link. Otherwise it says No Dock data yet. Tasks done and Customer last opened are not in the scrape, so they are not shown. No Dock API key. No schema migrate.",
      "No fields, slips, history, audit, or analytics were removed.",
    ],
  },
  {
    version: "1.18.51",
    date: "2026-12-14",
    summary: "A client added on Forecast shows on the Roster, including when the customer is live or excluded from analytics.",
    highlights: [
      "Forecast has Add client. It writes the implementation engagement the Roster lists. Saving the same acronym again reuses that engagement.",
      "The Roster lists that engagement even when the customer is LIVE or excluded from analytics. Active still follows the handoff rule: a Handoff date that has arrived in Chicago, or Completed.",
      "Opening Roster or Forecast does not move accounts. No schema migrate.",
    ],
  },
  {
    version: "1.18.50",
    date: "2026-12-14",
    summary: "Roster Handed off waits for a handoff date or a completed engagement. Pre go-live is no longer its own tab.",
    highlights: [
      "A site stays on Active, including pre-go-live and live sites, until the Handoff date is today or earlier in Chicago, or the engagement status is Completed.",
      "Going live, a Prism live or complete status, customer LIVE, and a complete phase no longer move the row by themselves. A past go-live date still does not.",
      "The Pre go-live chip is gone. The status badge stays. An old pre-go-live link opens Active. No schema migrate.",
    ],
  },
  {
    version: "1.18.49",
    date: "2026-12-08",
    summary: "Roster opens on Active sites. Handed off holds completed and support handoffs.",
    highlights: [
      "Roster (/management/engagements) defaults to Active. Active, Handed off, and All stay in the address bar, with counts.",
      "A site is handed off when the project is COMPLETED, the capacity handoff date is today or earlier, the recorded phase is complete, or the status says live or complete. A past go-live date alone stays on Active.",
      "Handed-off rows show the handoff date, or the go-live date when there is no handoff date. No schema migrate.",
    ],
  },
  {
    version: "1.18.48",
    date: "2026-12-02",
    summary:
      "Capacity viewer can open Team capacity and nothing else. An owner or admin assigns the role in Settings and can set a temporary password.",
    highlights: [
      "Migration 0040 adds the CAPACITY_VIEWER role. After sign-in they land on /management/capacity. The sidebar lists only Team capacity.",
      "Every other page redirects there. Server actions and session APIs return 403. Edit, hide, reorder, and slip controls are hidden on the capacity page.",
      "Settings → People has a Role control. Choose Capacity viewer. This release does not change anyone's role by itself.",
      "Settings → People can set a temporary password for an active teammate. It is shown once, must be changed at first sign-in, and is never written to the audit log. An admin cannot set an owner's password.",
    ],
  },
  {
    version: "1.18.47",
    date: "2026-11-16",
    summary:
      "Forecast+ suggests the lead with the most room and sits in the sidebar. The archived playbook button is gone.",
    highlights: [
      "Add to roster ranks active people marked Can lead by free hours in the projected window. The suggestion is pre-selected and can be changed.",
      "Data analytics has Forecast+ next to Forecast. It opens /management/engagements/new.",
      "No schema migrate.",
    ],
  },
  {
    version: "1.18.46",
    date: "2026-11-16",
    summary:
      "A completed or live site can take a handoff date. On that date it leaves the Team capacity tiles. Clearing the date puts it back. Prism import does not overwrite the date.",
    highlights: [
      "Edit engagement and the customer profile have Handoff date. The hint is Removes from capacity.",
      "The profile shows Handed off and the date. Team capacity cards, specialist load, and the dashboard drop the site once the date is today or earlier.",
      "Migration 0039 adds capacity_handoff_on. It is separate from the Hand off to Support stamp. No other archived modules change.",
    ],
  },
  {
    version: "1.18.45",
    date: "2026-11-13",
    summary:
      "The Analysis owner scorecard lists active staff. Former people are hidden unless Include former is on. Someone with no completed sites is labeled, and a 0% bar is a real on-time rate.",
    highlights: [
      "Completed sites still count for the implementation lead. Co-lead and the 3rd specialist are not on completed history.",
      "Active staff with no finished sites show “No completed sites yet” instead of a blank bar.",
      "No schema migrate.",
    ],
  },
  {
    version: "1.18.44",
    date: "2026-11-13",
    summary:
      "The Prism roster sorts and filters from the address bar. Portfolio staff can edit customer details, and Prism import leaves those edited fields alone.",
    highlights: [
      "Click a roster column to sort. Search by customer or acronym, and filter by owner or status. Reload keeps the same list.",
      "Edit engagement and the customer profile save name, acronym, practice type, contact fields, logo URL, CRM link, contract date, and expected ARR.",
      "Migration 0038 records which of those fields were edited. A later Prism import does not overwrite them. Product type still comes from the playbook.",
    ],
  },
  {
    version: "1.18.43",
    date: "2026-11-12",
    summary:
      "An engagement can have an optional 3rd specialist. Primary, co-lead, and 3rd specialist each have a percent, and those percents total 100.",
    highlights: [
      "Roster → Edit engagement shows Primary owner, Co-lead, and 3rd specialist. An empty slot has no percent. Save keeps the people you picked.",
      "Team capacity, Forecast, and the customer profile count the 3rd specialist's share of the hours.",
      "Migration 0037 adds the 3rd specialist and backfills percents from the current split. Prism import does not clear a path-set 3rd specialist or those percents.",
    ],
  },
  {
    version: "1.18.42",
    date: "2026-11-12",
    summary:
      "Roster → Edit engagement keeps the co-lead after Save. The customer profile can set it too. Project settings stays archived. Only an active teammate marked Can lead, and not the lead, can be chosen.",
    highlights: [
      "Edit engagement writes co-lead and remounts that dropdown from the saved person, so Save no longer snaps it back to None.",
      "The profile opened from a Prism customer name has Co-lead and lead share. Save writes those two fields and leaves dates and slips alone.",
      "The co-lead list follows Settings → Can lead, including a person whose flag is stored on the settings row.",
      "No schema migrate.",
    ],
  },
  {
    version: "1.18.41",
    date: "2026-11-11",
    summary:
      "A customer name on Prism opens a short read-only profile. FBH is set live on 21 Oct 2026 even when that acronym is no longer in the Prism dump. The data-jobs apply checkbox says that it writes.",
    highlights: [
      "Prism customer names open /projects/{id}: status, lead, co-lead, kickoff, go-live, and slips. The project list, tasks, and the customer editor stay archived.",
      "PATH data jobs → prism-apply with apply checked updates the existing FBH project to Live and go-live 2026-10-21. It does not add or archive other customers.",
      "No schema migrate.",
    ],
  },
  {
    version: "1.18.40",
    date: "2026-11-11",
    summary:
      "PATH data jobs treats the apply checkbox as on whether Actions sends it as a boolean or the word true. prism-diff still does not write.",
    highlights: [
      "prism-apply writes when apply is checked. A manual dispatch was skipping that step because the checkbox arrived as the text true.",
      "The daily-brief backfill uses the same check before it opens the database firewall or writes. No schema migrate.",
    ],
  },
  {
    version: "1.18.39",
    date: "2026-11-11",
    summary:
      "Prism import keeps a co-lead when Prism has no co-owner, and adds only the slip events that are not already on the project. PATH data jobs can write that import when the job is prism-apply and apply is turned on.",
    highlights: [
      "An empty Prism co-owner does not clear the PATH co-lead. A co-owner in Prism is set, and the dry-run shows the co-lead.",
      "Slips already on a project stay. Prism slips with a new from-date and to-date are appended. Nothing slip-related is deleted.",
      "Actions → PATH data jobs → prism-apply writes only when apply is true. prism-diff stays a dry-run. No schema migrate.",
    ],
  },
  {
    version: "1.18.38",
    date: "2026-11-11",
    summary:
      "Prism import matches an existing PATH customer before it adds one. A second run does not create another roster row. Archived and unclear matches are reported and left alone. ReShawn Beard is not imported. FBH is live on 21 Oct 2026. TLA is Discovery when that acronym is in the dump.",
    highlights: [
      "Match order is Prism id, then PATH code or acronym, then the customer name. Blank keys do not match. Two candidates are reported as ambiguous and not written. An archived-only match on a live customer is skipped.",
      "Dry-run lists each customer and slip as matched, new, ambiguous, or skipped, with status, go-live, kickoff, and lead. Oct 1 roster shells that duplicate a PATH customer are listed and not deleted.",
      "TLA was added in Prism after the 1 Oct 2026 dump. The Discovery override is keyed by acronym and applies when a dump includes TLA. FBH's customer status is Live and the go-live date is 2026-10-21.",
      "Lead, exempt, and director on people already in PATH stay as saved. People added in Settings stay path-managed. No schema migrate.",
    ],
  },
  {
    version: "1.18.37",
    date: "2026-10-30",
    summary:
      "An owner or admin can add a team member from Settings. Prism import and the staff seed leave that person alone, and they no longer reset lead, exempt, or director on people already in PATH.",
    highlights: [
      "Settings → Add team member asks for name, email, role, lead, exempt, and director. Hours start at 30. The person is stored on the user and on Settings → People.",
      "A person added there is marked path-managed. Import and seed-staff-logins skip them. Existing people keep the lead, exempt, and director flags already saved.",
      "Migrate 0036_path_managed. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.36",
    date: "2026-10-26",
    summary:
      "PATH data jobs opens the Prism SQL firewall in the server's own resource group. pimsy-prism-sql is not in the PATH group.",
    highlights: [
      "The group comes from az sql server list, then optional PRISM_SQL_RESOURCE_GROUP, then pimsy-implementations. The same group is used to remove the rule.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.35",
    date: "2026-10-26",
    summary:
      "PATH data jobs can dump Prism SQL itself before a dry-run diff. Leave the artifact inputs blank and it writes a fresh prism-dump.json, then uploads the dump and the diff report.",
    highlights: [
      "prism-diff still never passes --apply. apply stays false unless a backfill should write.",
      "A blank artifact opens a temporary firewall rule on pimsy-prism-sql, runs the Prism dump, then removes that rule. An uploaded dump is still accepted as an override.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.34",
    date: "2026-10-23",
    summary:
      "Staff pages use a 1760px content column. Card grids add columns on a wide window. Team capacity no longer edits exempt, can lead, or director. Those flags are on Settings. Impl hrs/wk on the card is read-only.",
    highlights: [
      "The staff shell cap is 1760px, with the same side padding. Pages that already opt into full width stay full width. Repeating cards use auto-fill columns (at least 300px, one column on a narrow phone). Tables keep their horizontal scroll.",
      "Team capacity specialist cards no longer show Exempt, Can lead, or Director. Settings → People shows and saves all three, plus hours. Impl hrs/wk stays on the card as a read-only value.",
      "Migrate 0035_person_director copies user.is_director onto the Settings person row. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.33",
    date: "2026-10-23",
    summary:
      "Daily backfill stores a Dock gap file, or a day missing thread data, as a gap. It reads delivery-status metrics and prism-live markdown. PATH data jobs can dry-run a Prism diff or the backfill.",
    highlights: [
      "A dock-wip or dock-threads file with gap true is a gap row. Counts stay empty. A Dock WIP file with no thread file is a gap. WIP shape comes from the file's fields. Overdue is stored only when the file has it.",
      "delivery-status.json metrics fill thread counts and the day-over-day note. prism-live markdown fills team hours, capacity, slip days, and the active, stalled, and special counts.",
      "Actions → PATH data jobs runs prism-diff (dry-run, report artifact) or daily-brief-backfill. apply defaults to false. Snapshots come from an Actions artifact or snapshots/daily-brief. Customer files stay out of git.",
    ],
  },
  {
    version: "1.18.32",
    date: "2026-10-23",
    summary:
      "Dashboard home charts weekday snapshots: Dock WIP, threads, Prism load, slips, and Zendesk. Pre-Oct 5 and post-Oct 5 WIP shapes share one fact row. Missing weekdays are gap days.",
    highlights: [
      "daily_facts and daily_fact_owners store WIP sites, overdue tasks, task progress, target passed, owner and team mix, threads waiting on PIMSY vs customer, Prism load and capacity, slip days, and Zendesk open tickets.",
      "POST /api/internal/daily-brief/ingest accepts one JSON snapshot. npm run db:ingest:daily-brief and npm run db:backfill:daily-brief print a dry-run until --apply. Sample files are not in this change.",
      "Prism Overview is the dashboard home. Gap days and the latest owner mix sit behind Gaps and owner mix.",
      "Migrate 0034_daily_facts. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.31",
    date: "2026-10-23",
    summary:
      "Analysis adds era and an owner scorecard. The hire banner uses the Settings lead time. The morning snapshot includes that lead time, pipeline, slips, and the next 14 days.",
    highlights: [
      "Completed history stores prism_era (legacy or current). Analysis groups on-time % and variance by era. Older imports still match the era written in the description.",
      "Owner scorecard stays the on-time table. Slip days stay split by customer and PIMSY.",
      "Hire now names the Settings hire lead, default 8 weeks, on Overview and Forecast.",
      "GET /api/prism/snapshot adds hireLeadWeeks. It still reads PATH only.",
      "Migrate 0033_prism_era. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.30",
    date: "2026-10-23",
    summary:
      "Roster, engagement edit, slips, team, capacity, and forecast read Settings. A Prism SQL dump can be diffed against PATH before any upsert. Dry-run only until --apply. No rows are deleted.",
    highlights: [
      "Roster filters, status lists, and slip causes come from Settings. The slip form says who has to approve and the threshold in days.",
      "Team hours, lead, and exempt follow the Settings person row. Saving a flag writes that row and the user columns. Former staff sit behind Former.",
      "npm run db:import:prism-diff prints a field diff from a Prism SQL dump (customers, slips, completed work). PATH keeps logins. --apply upserts. The script is not run by the app.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.29",
    date: "2026-10-23",
    summary:
      "Workspace settings live on Settings. Estimator, capacity, statuses, slip approval, and the other hardcoded lists are seeded from today's values and can be edited by an owner or admin. Migrate 0032_path_config. A director approves every go-live slip.",
    highlights: [
      "/settings: one section each for load model, phases, statuses, slip causes, slip approval, roles, people, estimator weights, service lines, analytics exclusions, hiring, holidays, tags, custom fields, templates, and the Dock allowlist. Owners and admins can edit. Other staff can read.",
      "Migrate 0032_path_config adds the settings tables and seeds the v1.18.28 numbers. Estimator and capacity stay the same until a setting changes. Empty tables fall back to those numbers.",
      "Load model stays even spread. Phase curve is a setting. Stalled, special, and pre-go-live are statuses. Pre-go-live holds 2 hours a week.",
      "A director approves every go-live change. Owners can always approve. Declining a slip stays with whoever can write the site. Approver role and threshold days are on Settings.",
      "PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.28",
    date: "2026-10-13",
    summary:
      "Team capacity shows each customer's go-live on the specialist card. The label uses the current approved go-live, as Go-live Nov 3. A site with no date shows —. No schema migrate.",
    highlights: [
      "/management/capacity: each site listed on a specialist card shows Go-live and a short date next to the acronym. Unassigned sites use the same line.",
      "The date is projects.targetGoLiveDate, the go-live the capacity slip form updates only when the change is approved. An unapproved slip does not change the label.",
      "No date shows —. No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.27",
    date: "2026-10-13",
    summary:
      "Team capacity can hide a person from that page. Owners, admins, and managers use Hide on the card. Hidden people leave the capacity totals. Show hidden (N) brings the card back so you can unhide them. Other analytics pages stay the same. Migrate 0031_capacity_hidden. No rows are deleted.",
    highlights: [
      "/management/capacity: each specialist card has Hide. Hidden people drop out of the cards, the weekly forecast columns, the workload list, department capacity, peak week, headroom, and hire-now on this page.",
      "Show hidden (N) on Team capacity lists those cards with Unhide. Totals stay without them until they are unhidden.",
      "The flag is user.capacity_hidden (default false). Forecast, Team, Overview, Executive, and Weekly meeting are unchanged.",
      "Migrate 0031_capacity_hidden. Adds the column only. No data is deleted. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.26",
    date: "2026-10-13",
    summary:
      "Day-to-day project work is hidden behind PATH_DAY_TO_DAY. Portfolio is the staff landing page. Dock delivery stays read-only and refreshes daily from the existing ingest. No schema migrate. No HubSpot writes.",
    highlights: [
      "PATH_DAY_TO_DAY unset hides Dashboard, My work, Inbox, Projects, Customers, Waiting on, and task tracking from the nav, the top bar, and Analytics pages. Set PATH_DAY_TO_DAY=1 to bring them back. OWNER, ADMIN, and MANAGER land on Portfolio (`/reports`). Other staff land on Settings.",
      "Analytics stays: Portfolio, Overview, Executive, Weekly meeting, Forecast, Team capacity, Team, Analysis, and Dock delivery. Team capacity still records phases, slip history, and go-live approval.",
      "Data analytics → Dock delivery lists each active Implementation WIP site by acronym. Short counts: Late, PIMSY, Customer. Expand a site for overdue context and threads split into waiting on PIMSY and waiting on the customer. Dock links open Dock. PATH does not import the tasks.",
      "Daily 08:15 America/Chicago: Logic App pimsy-cron-dock-delivery posts dock-wip.json and dock-threads.json to the existing POST /api/internal/dock-delivery/ingest (migration 0030_dock_delivery). GitHub workflow dock-delivery-ingest.yml is the fallback when DOCK_STORAGE_STATE is set. PATH does not log in to Dock and does not write to HubSpot.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.25",
    date: "2026-10-13",
    summary:
      "Reverts HubSpot on create. Saving a project no longer fills contract date or expected ARR from the linked deal. The 1.18.22 history note stays. No schema migrate.",
    highlights: [
      "New project, Add to roster, and About save store the deal URL only. PATH does not fill empty projects.contractDate or projects.expectedArr from HubSpot.",
      "Pull from HubSpot is removed from About. Staff About still shows deal name and stage when HUBSPOT_ACCESS_TOKEN is set. Existing contract date and expected ARR values stay. PATH does not write to HubSpot.",
      "The 1.18.22 Update History note stays as the record of what shipped then. This release undoes that behavior.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.24",
    date: "2026-10-05",
    summary:
      "Needs attention shows the site name on one line. The progress percent and the EHR+RCM label no longer sit on top of each other. No schema migrate.",
    highlights: [
      "Dashboard Needs attention (and the same row on Projects and a customer page) keeps a minimum width on the site name and ellipsizes the rest. A narrow card cannot crush the title into single letters.",
      "The product label (EHR, RCM, or EHR+RCM) sits under the progress bar. The percent and the task count stay above the bar. Go-live, health, status, and lead stay on the row and wrap under the name when the card is narrow.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.23",
    date: "2026-10-05",
    summary:
      "Learning Center Getting started includes the PIMSY Implementation Customer Guide. The PDF is a public app file, not a signed Dock link. No schema migrate.",
    highlights: [
      "Getting started, after Getting started with PIMSY v2: PIMSY Implementation Customer Guide. Summary is “Ready to apply.” Opens /learning/PIMSY-Implementation-Customer-Guide.pdf.",
      "The file is public/learning/PIMSY-Implementation-Customer-Guide.pdf. Same-origin path. Not a Dock space link and not a signed GCS URL.",
      "No schema migrate. After deploy, run npm run db:seed -- --templates-only so Learning Center rows pick up the new item.",
      "PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.22",
    date: "2026-10-03",
    summary:
      "HubSpot on create fills empty contract date and expected ARR from a read-only deal pull. Staff paste the deal URL. PATH never writes to HubSpot. No schema migrate.",
    highlights: [
      "New project, Add to roster, and About save store the deal URL. When HUBSPOT_ACCESS_TOKEN is set and the URL has a deal id, PATH GETs the deal and fills empty projects.contractDate and projects.expectedArr. Staff-entered values stay. Clearing the URL does not wipe them.",
      "Contract date defaults to HubSpot closedate. Expected ARR defaults to amount. Overrides: HUBSPOT_DEAL_CONTRACT_DATE_PROPERTY and HUBSPOT_DEAL_ARR_PROPERTY. An empty custom value falls back to the standard property. About still shows deal name, stage, and close date. Pull from HubSpot on About fills empty CEO fields when a deal is linked and the token is set.",
      "Token unset stores the URL only and does not block create. Customer portal does not receive the token, deal URL, contract date, or expected ARR.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.21",
    date: "2026-10-02",
    summary:
      "Prism Dock delivery shows Implementation WIP overdue tasks and open threads from a Dock scrape. PATH links by acronym. Migrate 0030_dock_delivery. Dock tasks are not imported.",
    highlights: [
      "Data analytics → Dock delivery (`/management/dock-delivery`). Chips for WIP sites, overdue tasks, open threads, waiting on PIMSY, waiting on customer, and last refreshed. The table sorts by acronym. Expand a row for Dock thread links.",
      "Match is case-insensitive: projects.crmAcronym, then projects.code. The acronym is kept when nothing in PATH matches. A hidden overdue column shows as —.",
      "Ingest: npm run db:ingest:dock-delivery -- --wip dock-wip.json --threads dock-threads.json --apply, or POST /api/internal/dock-delivery/ingest with Bearer DOCK_DELIVERY_INGEST_SECRET. The last 8 snapshots are kept. The same board does not insert a duplicate.",
      "Scrape runs where a Dock session exists (CDP or storageState). See scripts/dock/README.md. PATH App Service does not log in to Dock. Weekday Logic App / CoS box posts the JSON.",
      "Migrate 0030_dock_delivery. Analytics tables only. No task or playbook writes. Logos, Executive comments, and Team capacity are unchanged. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.20",
    date: "2026-10-02",
    summary:
      "Team capacity lists each site under the specialist who owns it, with a phase dropdown, special tag, and full slip history. A slip asks before it moves go-live. Suggested go-lives land on Monday. Migrate 0029_capacity_phase.",
    highlights: [
      "/management/capacity: specialist cards keep their load bar and list that person's sites underneath (co-leads see their share). Pipeline stays off the cards. Unassigned sites stay in their own group.",
      "Phase on each site is Kickoff, Discovery, Config, Training, Pre Go-Live, or Complete. Italic text is the model guess and is not saved until someone picks a phase.",
      "prism_note special shows a purple special badge. Stalled, pre-go-live, and pre-kickoff badges stay on the row. +Nd slip is days past the initial go-live.",
      "Edit on a site shows every slip (from, to, days, cause, note). Untagged slips stay flagged. Declining the go-live prompt still saves the slip and leaves the date alone.",
      "Slip days suggest the next Monday. A weekend date moves to Monday (or back to Friday when the date is pulled earlier). An explicit weekday is kept.",
      "Migration drizzle/0029_capacity_phase.sql adds project.current_phase and slip_event.go_live_applied. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.19",
    date: "2026-10-02",
    summary:
      "Executive comments are saved on the project, and the CEO sheet can be filled from the implementations spreadsheet. Migrate 0028_ceo_comments.",
    highlights: [
      "Comments on Executive are an editable cell on the project (projects.ceoComments). Empty stays blank. Save sits with contract date, expected ARR, and status. Project status updates are unchanged and no longer fill this column. Migrate 0028_ceo_comments.",
      "npm run db:sync:executive-sheet is a dry run. npm run db:sync:executive-sheet -- --apply writes contract date, expected ARR, CEO status, the three go-live dates, and comments when the sheet cell is not empty. Empty sheet cells do not clear PATH. Assigned IS is not taken from the sheet. Unmatched acronyms are not created.",
      "Match the sheet Abbreviation to projects.crmAcronym, projects.code, or projects.prismClientId. An implementation project on the Executive book wins. If several would show on the book, the row is skipped and listed.",
      "Azure: set DATABASE_URL, deploy, run npm run db:migrate, then npm run db:sync:executive-sheet -- --apply. The CSV is data/executive-contract-dates.csv.",
      "PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.18",
    date: "2026-10-02",
    summary:
      "Customers and projects show a practice logo. Upload or paste a URL when you add a customer or project. A one-time Dock import can fill existing customers by acronym. Migrate 0027_customer_logo.",
    highlights: [
      "customer_account.logo_url stores an https image link. An uploaded PNG, JPG, GIF, or WebP is stored with the existing file backend (local disk or Azure blob) and shown from /api/customer-logos/[id]. Projects use the customer’s logo.",
      "The mark is a small avatar on the Customers list, Projects list, customer page, project header, and the customer portal. Missing logos fall back to initials.",
      "Set it on Add customer, New project, the customer Account card, or Project settings → Customer logo. Later customers do not need Dock.",
      "One-time Dock pull: npm run db:import:dock-logos (dry-run), then npm run db:import:dock-logos -- --apply. Needs DOCK_API_KEY from Dock Settings → API, or a JSON snapshot. Matches acronym / CRM key. --overwrite replaces a PATH upload or a different URL. HubSpot is not read.",
      "Migrate: npm run db:migrate applies 0027_customer_logo (logo_url, logo_storage_key on customer_account). PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.17",
    date: "2026-10-02",
    summary:
      "Staff pages keep their text and controls readable when the window is narrow. Sidebar sections, lists, chips, and dense tables wrap or scroll inside the page. No schema migrate.",
    highlights: [
      "The accordion (Day-to-day project work, Data analytics, PATH settings) stays on the page below 1024px, full width and scrollable, and returns to the left column on a laptop. Section headers wrap. Long links truncate, with the full label on hover.",
      "Project tabs, customer rows (including EHR+RCM), queue chips, and card headers wrap instead of stacking on top of each other.",
      "Executive, Forecast, Team capacity, Analysis, and Implementation Dashboard tables scroll inside the card. Roster stays fitted to the page; dates and status no longer paint over the next column.",
      "The headroom chart scrolls sideways inside the card so week labels do not overlap.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.16",
    date: "2026-10-02",
    summary:
      "Customers and Projects load again. The handed-off list no longer passes a function into a client component. No schema migrate.",
    highlights: [
      "Show handed off still hides sites only after project.supportHandoffAt is set. The lists render with a layout name instead of a wrapper function, which is what crashed both pages on 1.18.15.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.15",
    date: "2026-10-02",
    summary:
      "Staff sidebar uses three accordion sections: Day-to-day project work, Data analytics, and PATH settings. The old Admin link is Implementation Dashboard, under Data analytics. The engagements list is titled Roster and is not in the sidebar. Customers and Projects hide a site only after Hand off to Support. Product type is EHR, RCM, or EHR+RCM from every product on the site. No schema migrate.",
    highlights: [
      "Section headers expand and collapse. This browser remembers which sections were left open. Day-to-day starts open. The section that contains the current page stays open so the active link is visible.",
      "Day-to-day project work: Dashboard, My work, Inbox, Projects, Customers, Waiting on.",
      "Data analytics: Portfolio, Implementation Dashboard, Overview, Executive, Weekly meeting, Forecast, Team capacity, Team, Analysis. No Engagements item, and no Prism or Management heading.",
      "PATH settings: Templates, File library, Learning Center, What's new, Settings. What's new lives here; the sidebar footer shows the version only.",
      "/management/engagements still opens. Its page title is Roster. Same other routes and the same role gates.",
      "Customers and Projects: Show handed off reveals sites whose Hand off to Support task set project.supportHandoffAt. Default is hidden. LIVE, go-live dates, and Onboarded do not hide a site. This browser remembers the toggle.",
      "Product type on Customers, Projects, and Executive is EHR, RCM, or EHR+RCM. Adding RCM onto a site (projects.sourceProjectId) keeps EHR in the label, so the path rewrite to RCM Prism does not show RCM alone. EHR tasks on an RCM path do the same. A customer card combines its projects.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.14",
    date: "2026-10-02",
    summary:
      "Task lists show Dock descriptions, a Punch filter, and collapsible completed sections. Waiting-on-customer buckets filter by Discovery, Configuration, and Training. No schema migrate.",
    highlights: [
      "Staff and portal task rows show a short Dock description when the live note is blank or still the old catalog blurb. Staff-written notes still win. My work and Dashboard use the same copy. No playbook resync.",
      "Punch keeps open items and the parent they sit under, and hides finished children. Search still matches title and description. Press / to focus the filter. This browser tab remembers the last filter.",
      "Finished sections collapse under “N completed sections” on the staff task list. Finished groups inside an open section still collapse. Nested rows stay on one indent, with a checklist dot instead of a Specialist badge.",
      "Waiting on customer (Dashboard, My work, project Overview, Portfolio) still groups Discovery, Configuration, and Training. Click a bucket to show only that area; click it again for the full chase list. Other stays on the list.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.13",
    date: "2026-10-02",
    summary:
      "EHR and EHR+RCM share the 90-day schedule. Accessing Pimsy sits after Site Configuration. Template tabs drop the extra New project chip and the repeated Learning Center sections. No schema migrate.",
    highlights: [
      "EHR+RCM uses the same 90-day go-live scale as EHR, so shared phase and task day counts match. RCM tabs on that path stay on their own offsets and no longer stretch Forecast config or training windows.",
      "Playbook tab order: Site Configuration, Accessing Pimsy, Billing Configuration. Connected billing copies stay. New project is a button, not a template tab.",
      "Learning Center edit sits on the section. The second copy of each section is gone.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.12",
    date: "2026-10-02",
    summary:
      "Navy staff utility bar, EHR phase chips, and calmer Executive and Engagements tables. No schema migrate.",
    highlights: [
      "Staff shell: navy top bar with site search, Alerts (inbox unread), and profile. The left nav stays the depth menu.",
      "Discovery, Config, and Training chips use the EHR secondary palette from 1.18.10 (slate #4b7095, gold #ffe28e, sage #89a55b / #cedeba). Empty states sit on a soft blue panel. The flat “None” line is All clear.",
      "Executive and Engagements: navy header band, status with color and text, blank cells instead of em dashes.",
      "In review, waiting on customer, and RCM use the EHR maroon family (#90545e / #e9dbd6) instead of Prism violet (#6941c6). Violet stays on Director and Go-live.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.11",
    date: "2026-10-02",
    summary:
      "Portal and staff Customer view share one Areas nav. Unused invite form and workbook alias are removed. New project roles save the current staffing names. No schema migrate.",
    highlights: [
      "Customer portal project pages and staff Customer view both use CustomerAreaNav (`src/components/customer-area-nav.tsx`). Portal still links Learning Center to `/portal/learn`. Staff Customer view still has no learn route.",
      "Customer page uses PortalContactsPanel (`src/app/(app)/customers/[id]/portal-contacts-panel.tsx`). InviteContactForm and `invite-contact-form.tsx` are removed.",
      "Workbook fan-out is `shouldFanOutWizardWorkbook` only. The `shouldAttachWizardWorkbook` alias is removed.",
      "Adding or changing a project member stores IMPLEMENTATION_SPECIALIST, T1_BILLING_SUPPORT, and RCM_IMPLEMENTATION_SPECIALIST. Older SPECIALIST / RCM / BILLING_SUPPORT rows still match. The database enum is unchanged.",
      "PIMSY Implementation Customer Guide stays off the Learning Center. The Dock signed GCS URL is not hardcoded. Re-host notes: `src/db/learning-center-catalog.ts` (DOCK_LC_ASSETS / LEARNING_CENTER_SECTIONS) and the omit check in `tests/dock-parity.test.ts`.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.10",
    date: "2026-10-02",
    summary:
      "Cutover banner on Dashboard, Projects, and project Overview. Dashboard queue chips for at risk, go-lives, overdue, and waiting on customer. Team capacity and Analysis sit under Prism. No schema migrate.",
    highlights: [
      "Staff banner: roster and time slips are live in PATH; tasks are still in Dock. Dismiss stays in this browser (`path.cutover-banner.dismissed`). The customer portal does not show it.",
      "Dashboard chips use the EHR secondary palette with counts from the existing portfolio summary: at risk, go-lives in 30 days, overdue tasks, and open customer actions.",
      "Prism tabs and the sidebar share one nav list. Team capacity is `/management/capacity` and Analysis is `/management/analysis`. `/reports/capacity` and `/reports/analysis` redirect. Headroom card order still uses `path.capacity.member-card-order`.",
      "Admin (`/admin`) is the directory. Prism stays `/management`. The `/management/staffing` alias is removed.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.9",
    date: "2026-10-01",
    summary:
      "Executive columns sort on click. Team capacity headroom cards can be reordered, and this browser remembers that order. No schema migrate.",
    highlights: [
      "Executive (`/management/executive`): click a column heading to sort; click again to flip ascending and descending. The active column shows ↑ or ↓. Name, abbreviation, product type, contract date, expected ARR, initial / current / actual go-live, assigned IS, status, and comments. Empty cells stay last. The CEO sheet order stays until a column is picked. Contract date, expected ARR, and status still save on the row.",
      "Team capacity (`/reports/capacity`): drag a Team headroom card, or use Up / Down (arrow keys on the grip work too). Order is stored in this browser only. Hours, badges, and capacity math are unchanged. Forecast columns and the workload list stay in their existing order.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.8",
    date: "2026-10-01",
    summary:
      "CEO implementation book at /management/executive. Live name, abbreviation, product, go-live, specialist, and latest update. Contract date, expected ARR, and CEO status are new. Migrate 0026_ceo_executive.",
    highlights: [
      "Prism → Executive is the weekly CEO sheet: one table, same columns, empty cells are —.",
      "Name and abbreviation come from the customer and crm acronym. Product is EHR, RCM, or EHR+RCM from the playbook and RCM track. Assigned IS is the project lead plus IS-role members. Comments are the latest project update.",
      "Initial, current, and actual go-live stay on the existing project dates. PATH Open replaces the Dock link. No dock URL column.",
      "Contract date, expected ARR, and status (Not yet started, Paused, In Process - On track, In Process - Off track, Live) are filled on the row. Migrate 0026_ceo_executive.",
      "Sits on the flatter Prism nav from 1.18.7 (Overview, Executive, Weekly meeting, and the rest). Weekly meeting cards are unchanged.",
      "PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.7",
    date: "2026-10-01",
    summary:
      "Prism Weekly meeting is a sortable card list (nearest go-live first). Record slip opens on the card. Prism nav puts Weekly meeting, Forecast, Team capacity, and Analysis one click away. No schema migrate.",
    highlights: [
      "Weekly meeting (`/management/weekly`): cards show acronym, name, lead, go-live, health, status, progress, days to go-live, days since kickoff, and last slip. Record slip opens on that card.",
      "Sort on the page: nearest go-live (default), latest go-live, longest since kickoff, newest kickoff, last slip, health, and lead. Kickoff age uses the existing project start date. No schema migrate.",
      "Prism sidebar and tabs: Overview, Weekly meeting, Forecast, Team capacity, Team, Engagements, Analysis. Overview stays highlighted only on the overview.",
      "PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.6",
    date: "2026-09-18",
    summary:
      "Type @ in comments and project updates to mention PATH staff and this site’s customer contacts. Short-name picker inserts tokens; chips in display; MENTIONED in-app and email. No schema migrate.",
    highlights: [
      "Staff comments and project updates: type @, pick a short name, insert `@[Morgan](user:id)` in the body. Portal shared comments use the same picker for the implementation team plus this site’s contacts.",
      "Who: staff composer lists active PATH staff plus this site’s customer contacts. Portal lists project staff (and the lead) plus this site’s contacts — not another customer, not the whole directory.",
      "Internal comments/updates never notify a customer, even if a contact token is pasted. Shared mentions use existing MENTIONED (in-app always; email per Mentions alert prefs, immediate, not the customer digest). Staff and portal deep links.",
      "Chips on staff comments, project updates, portal comments, and portal / Customer view update summaries. Edit still notifies only newly added mentions. Edit/delete rules unchanged from 1.18.3.",
      "No schema migrate — tokens live in the body; notifications reuse the existing type. Thursday Updates instruction and Imp Spec reminder stay as shipped in 1.18.5. No recordings or RCM tags in this slice.",
      "PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.5",
    date: "2026-09-18",
    summary:
      "Thursday account-update instruction on the staff Updates composer, and a weekly Imp Spec reminder for sites still missing this week’s update. Migrate 0025_status_update_due.",
    highlights: [
      "Staff project Updates: short standing prompt above the composer — every Thursday include temperature/health, site concerns, and whether risks were added. Copy lives in `src/lib/project-updates.ts`.",
      "Missing this week’s update = no status update authored by the site lead since Thursday 00:00 in the lead’s timezone (default America/Chicago). Covering-specialist posts do not clear it.",
      "Cron: POST/GET `/api/cron/weekly-status-update-reminder` with Bearer `CRON_SECRET`. Safe on the existing 15-minute Logic Apps (no-ops off Thursday / before 08:00 local). Preferred: Logic App `pimsy-cron-weekly-status-updates`, Thursday 08:00 America/Chicago.",
      "One email + in-app row per lead: “Due today: Provide account updates for sites X, Y, Z”. Staff alert default on (`STATUS_UPDATE_DUE`); customers never receive it.",
      "Migrate 0025_status_update_due: `ALTER TYPE notification_type ADD VALUE 'STATUS_UPDATE_DUE'`. No playbook resync. Does not add mentions, recordings, RCM tags, or extra edit/delete.",
    ],
  },
  {
    version: "1.18.4",
    date: "2026-09-18",
    summary:
      "Training recordings stay on each training task. Staff and customer Recordings views list those same links (title, session/date, Open). No second upload. No schema migrate.",
    highlights: [
      "Source of truth remains the Zoom link attached on the Training N task (or Recording Link child). Recordings tab aggregates; it does not add a second paste box.",
      "Staff project: Recordings tab next to Tasks. Short list with session label, date, visibility, Open. Session label opens the training task.",
      "Customer portal and Customer view: Recordings always in Areas for quick access, including the empty state.",
      "Settings no longer has a separate Add recording form. Pointer to the Recordings tab.",
      "No schema migrate. No @mentions, edit/delete, RCM tags, or weekly reminders in this slice.",
      "PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.3",
    date: "2026-09-18",
    summary:
      "Authors can edit or delete their comments, project updates, and risks; owners/admins can edit any. Updates include health. Soft edited mark. Migrate 0024_content_edited_at.",
    highlights: [
      "Comment, update, and risk text: author or OWNER/ADMIN. Covering specialists cannot rewrite someone else’s note.",
      "Project updates also edit health (on track / needs attention / at risk) and can update site health.",
      "Risks also edit severity. Short Edit / Delete with confirm. Soft “edited” when content changed. No revision log.",
      "Comments keep soft-delete (deleted_at). Updates and risks hard-delete. Does not change RCM chips or task-list comment counts from 1.18.2.",
      "Migrate 0024_content_edited_at: status_update.edited_at and risk.edited_at. task_comment already had edited_at / deleted_at.",
    ],
  },
  {
    version: "1.18.2",
    date: "2026-09-18",
    summary:
      "Projects list and About show an RCM chip when the RCM track is on (create-time EHR+RCM or Add RCM). Staff task list shows a comment count so back-and-forth is visible without opening the task. No schema migrate.",
    highlights: [
      "Projects tab: violet RCM chip next to the site acronym when playbook is EHR+RCM / RCM legacy / RCM_PRISM, RCM task counters are > 0, or an RCM work track exists.",
      "About (staff header + Kickoff & site, portal About): same RCM On tag. Add RCM already sets playbook_path to RCM_PRISM and refreshes rcm_task_count_*; detection now also treats create-time EHR_RCM.",
      "Staff project task list: speech-bubble count from live task_comment rows (not deleted). Portal already had the same badge from loaded SHARED comments.",
      "No schema migrate — counts aggregate from existing comments. No @mentions, edit/delete, recordings, or weekly reminders in this slice.",
      "PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.18.1",
    date: "2026-09-18",
    summary:
      "Completed task sections drop to the bottom of the staff project list. Incomplete sections keep original order; finished ones keep theirs as they accumulate. N/A counts as complete. Same sort on portal/customer-view area lists. No schema migrate.",
    highlights: [
      "Staff project task list: a phase/section moves under open sections when every task is DONE, N/A, or cancelled.",
      "Original order stays among open sections, and among completed sections as more drop down.",
      "N/A (task or whole section) counts as complete for this sort. Empty sections stay put.",
      "Portal Areas tabs and project / customer-view phase lists use the same rule from already-loaded statuses. No extra round-trip.",
      "Client-side / optimistic from loaded task statuses. Short Done chip. No schema migrate. No playbook or template batch work.",
    ],
  },
  {
    version: "1.18.0",
    date: "2026-09-18",
    summary:
      "Forecast+ weights from Alexander: 15 min/user, 30 min/location, 14d config with 4h/day scaling, 1.5h training sessions, new service lines, Intake Assistant. Existing snapshots stay until next save. Migrate 0023_intake_assistant.",
    highlights: [
      "Minutes / user 15 (was 30). Locations now add hours: locationCount × 30 min, not only complexity banding.",
      "Config calendar 14d base. Display load is configHours / 14. If that would exceed 4h/day, days = max(14, ceil(configHours / 4)). Never shorter than 14.",
      "Training: 1.0h session + 0.5h prep = 1.5h per curriculum session (was 2.5). Core sessions stay 7; MM/MAT/Psych Testing still add one advanced-clinical session.",
      "Payroll is 2h config plus +1h training allotment when selected — not an extra core session.",
      "Service-line hours: Group Therapy 1, Inpatient / Residential 5, Labs 2, EVV 2. New lines: Eating Disorder 2, Court Ordered Services 1. On New project / Add to roster / Edit engagement.",
      "Intake Assistant is a 2h add-on checkbox (not a service line), same pattern as state compliance. Column project_scope.intake_assistant via drizzle/0023_intake_assistant.sql. Default false.",
      "Existing stored project_scope snapshots are not bulk re-estimated. New scopes and Forecast use the new weights; hours refresh on the next save.",
      "No seed. Org setup 2 / billing 3 / other 2, 25 min/form page, core sessions 7, state compliance 2h, minimal org 10h, scheduling buffer 2d unchanged.",
    ],
  },
  {
    version: "1.17.4",
    date: "2026-09-18",
    summary:
      "About and Accessing Pimsy show the live PIMSY site link, not the HubSpot deal. CRM fields stay on create/edit for auto-create. No schema migrate.",
    highlights: [
      "About (staff, portal, Customer view): outbound site link is Live site from custom_fields.bookmark. HubSpot stays on Edit site profile / New project for CRM auto-create.",
      "Accessing Pimsy description and Open live site use the practice web URL. HubSpot/Zendesk URLs are never the live site. Legacy Bookmark / CRM attachments still match.",
      "New project: CRM acronym once (auto-create / About account). Live site labeled separately. HubSpot deal URL kept.",
      "Short labels. No schema migrate. No playbook resync — replaceable Accessing Pimsy copy rewrites on create/About save.",
    ],
  },
  {
    version: "1.17.3",
    date: "2026-09-18",
    summary:
      "PATH task complete feels instant: checkbox is optimistic, completion email/Teams no longer block the click, and the nav unread badge is a COUNT instead of loading the inbox. No schema migrate.",
    highlights: [
      "Mark done no longer greys the row until Resend and a full page refresh finish. The checkbox flips immediately; a failure rolls back.",
      "Completion email and Teams post run after the response (Next.js after()). In-app notification still created.",
      "Project task counters refresh in one FILTER query, not six sequential COUNT round-trips to Postgres.",
      "Staff/portal layout unread badge is a SQL count. Completing a task revalidates the layout; it no longer hydrates 500 inbox threads with participants.",
      "Training session side-effects skip the full-project task load unless the row is a training session, schedule, or child of one.",
      "No schema migrate. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
    ],
  },
  {
    version: "1.17.2",
    date: "2026-09-18",
    summary:
      "File library cards can replace a file or placeholder with a link (URL, keep title). Kind becomes LINK. No schema migrate.",
    highlights: [
      "Existing File / Image / Placeholder cards: Replace file or Replace with link.",
      "Replace with link pastes a URL and keeps the title. Kind becomes LINK; Open matches other links. Shared / Internal is unchanged.",
      "Short labels. No schema migrate. No playbook or template batch work.",
    ],
  },
  {
    version: "1.17.1",
    date: "2026-09-18",
    summary:
      "File library add is File, Image, or Link. Staff paste a title and URL; customers can open shared links. No schema migrate.",
    highlights: [
      "File library: File, Image, and Link as the add choices. Link is title + URL.",
      "Images store as IMAGE so they thumbnail on staff and portal when the item is shared.",
      "Shared links open in a new tab on portal Links & files (same visibility rules as before).",
      "Short labels. No schema migrate — library_asset already has kind FILE | IMAGE | LINK.",
    ],
  },
  {
    version: "1.17.0",
    date: "2026-09-17",
    summary:
      "PATH visual cleanup for adoption: staff and portal screens are shorter, more scannable, and calmer. Critical status (due, assignee, waiting-on, blockers) stays visible. No schema migrate.",
    highlights: [
      "Staff project home: drops the project-updates essay; Post update is the one primary action. Waiting-on, milestones, risks, and team stay as compact lists.",
      "Task list: rows keep title, due, assignee, blocked/customer/RCM chips; description and checklist bodies move to the task page (hover still shows a snippet). Footer how-to paragraph removed. Empty Unphased card hidden. Add RCM stays a button until clicked.",
      "Task detail: due and complete sit in the header; card subtitles cut. About Edit site profile and Extra fields collapse like Add RCM. Settings Record slip and Danger zone collapse by default.",
      "Shared chrome: tighter page/card headers, empty states, and badges (Shared / Internal). Nav labels unchanged. PATH remains Plan · Assign · Track · Handoff; Prism is the analytics module only.",
      "Portal included: home, project overview, tasks, and About lose helper paragraphs and row descriptions. Learning Center catalog from 1.16.5 is unchanged aside from shared header spacing.",
      "No schema migrate. No playbook seed or resync.",
    ],
  },
  {
    version: "1.16.5",
    date: "2026-09-17",
    summary:
      "Customer Learning Center is PIMSY EHR how-tos with Dock Storylane walkthroughs and public Getting Started / Tips PDFs — not a PATH implementation journey. Named cards; iframe embed for inline Storylanes.",
    highlights: [
      "Portal LC teaches PIMSY (charts, calendar, notes, providers, intake). Discovery worksheets, go-live checklists, and ClaimMD stay on project tasks — not in the library.",
      "Sections: Getting started (Intro, Getting started with PIMSY v2 PDF, Overview walkthrough, Tips V2 PDF), Password & access (Password Reset walkthrough + PIMSY desktop installer), Scheduling, Notes, Providers, Training (PIMSY modules 1–5 including Training 4 group notes).",
      "Wires Dock LC asset URLs (app.storylane.io / pimsy.storylane.io + public GCS PDFs). Never Dock space/page URLs. PIMSY Implementation Customer Guide.pdf omitted until PATH re-hosts (signed GCS not hardcoded).",
      "Iframe embed when the Storylane URL has embed=inline; share/popup Storylanes and PDFs also Open in a new tab (never View PDF). Catalog is a scannable list: title + Storylane/PDF + Open. Detail pages put the player first with a short Open control.",
      "No schema migrate. Refresh live catalog with `npm run db:seed -- --templates-only`. Search and role filters unchanged.",
      "PATH (Plan · Assign · Track · Handoff) hosts the portal; Prism stays the analytics module. Do not revive standalone Prism / nice-rock.",
    ],
  },
  {
    version: "1.16.4",
    date: "2026-09-17",
    summary:
      "Add RCM on an existing project stays a single button until you click it. The large RCM fields panel is hidden by default; already-on sites show a compact RCM chip instead of an empty form. No schema migrate.",
    highlights: [
      "Tasks hub and Settings: default is Add RCM only — no large RCM box until clicked.",
      "After Add RCM, start/target dates and billing/RCM assignees appear so the existing attach flow still saves.",
      "If RCM is already on the project, a compact RCM summary (dates and counts when present) replaces the form.",
      "No schema migrate. No playbook seed or resync.",
    ],
  },
  {
    version: "1.16.3",
    date: "2026-09-17",
    summary:
      "Hotfix restores corrupted portal/learn JSX from #60 and adds a serializable hrefPrefix for portal links. No schema migrate.",
    highlights: [
      "Restores portal/learn JSX corrupted by the #60 web edit.",
      "LearningCatalog uses serializable hrefPrefix for portal links.",
      "No schema migrate.",
    ],
  },
   {     version: "1.16.2",     date: "2026-09-17",     summary:       "Hotfix: portal learn no longer passes the removed itemHref function prop after #59. Azure deploy failed on the stale prop. No schema migrate.",     highlights: [       "Removes the non-serializable itemHref function prop from the portal Learning Center.",       "No schema migrate.",     ],   },   {
        version: "1.16.1",
        date: "2026-09-17",
        summary:
                "Learning Center no longer passes a function prop from the server component to the client catalog. Link URLs are built in the client from serializable item data. No schema migrate.",
        highlights: [
                "Fixes the /learning crash caused by the non-serializable itemHref function prop.",
                "No schema migrate.",
              ],
  },
  
  {
    version: "1.16.0",
    date: "2026-09-17",
    summary:
      "Template editing sets a task’s default assignee to a staffing role (Implementation Specialist, billing, customer lead, …) — not a named person. Creating a project from that playbook assigns those tasks to whoever holds the role. No schema migrate.",
    highlights: [
      "Templates already stored defaultRole (v1.9). The editor now lists PATH team roles plus Customer project lead and Customer billing, labeled Default assignee (role). There is no person picker on the playbook.",
      "Project create / template apply resolves that role from the site roster (Wave B join table, source AUTO_ROLE). A missing role holder leaves the task unassigned instead of crashing.",
      "Naming someone on the project later still uses additive auto-assign. Roles without a Wave B blanket (RCM specialist, directors) now also match tasks whose template defaultRole is that role. Existing assignees are kept.",
      "Customer portal and MEMBER membership scoping are unchanged. P1-G Billing Questionnaire still adds project lead + billing specialist.",
      "No schema migrate (extends template_task.default_role / task.default_role). Optional `npm run db:seed -- --templates-only` so Dock playbooks show customer-lead / customer-billing badges; live tasks are not rewritten. No playbook resync required.",
      "PATH (Plan · Assign · Track · Handoff). Prism stays the analytics module. Do not revive standalone Prism / nice-rock.",
    ],
  },
  {
    version: "1.15.0",
    date: "2026-09-17",
    summary:
      "Waves A–C are live on PATH. Footer/version is v1.15.0 after the major batch (any-specialist through customer digests). No schema migrate; no playbook seed/resync.",
    highlights: [
      "Shipped on live: any-specialist access, auto invite, slip/weekly meeting, Move, wizard /go, About/kickoff/CRM, business-day dues, waiting-on by area, Zendesk/Accessing Pimsy, EHR login audit card, kickoff extras, threads, multi-assignee/auto-assign (0017), Hand off to Support (0018), Discovery→Config (0019), Billing/RCM + Add RCM (0020), booking URLs (0021), training session (0022), customer digests (#39).",
      "Azure Logic Apps `pimsy-customer-digest` and `pimsy-cron-task-due-reminders` every 15 minutes with Bearer `CRON_SECRET`. Customer email stays batched; staff email stays immediate. Portal deep links only.",
      "Waiting-on-customer highlight buckets stay Discovery / Configuration / Training. Billing Configuration is the billing-team tab and groups under Other — not Site Configuration.",
      "Training 1 playbook copy uses nested checklist items (User Profile / Signature Capture and the rest). Live descriptions do not dump `- [ ]` markdown; first-class checklist rows remain.",
      "No schema migrate. No playbook seed or resync. PATH + Prism naming unchanged. Do not revive standalone Prism / nice-rock.",
    ],
  },
  {
    version: "1.14.4",
    date: "2026-09-16",
    summary:
      "Hotfix: Azure image build no longer fails TypeScript on a duplicate crmAcronym field in createProjectSchema after Zendesk/Accessing Pimsy and About/CRM merged.",
    highlights: [
      "src/actions/projects.ts createProjectSchema keeps one crmAcronym (About / kickoff CRM) plus crmKey / bookmarkUrl (Accessing Pimsy auto-fill) and hubspotDealUrl. Duplicate members from the #52 + #50 merge are gone.",
      "No schema migrate. Accessing Pimsy autofill and About/CRM fields unchanged.",
      "Customer email for due soon, overdue, and new messages from the PIMSY team is held in `notify()` and sent as one digest. Staff email for the same events stays immediate.",
      "Each digest row links to the exact portal task (`/portal/projects/…/tasks/…`) or conversation (`/portal/projects/…/messages/…`) — never staff `/projects/…`. Inbox / in-app notifications remain one row per task or message.",
      "Due-soon window is today and tomorrow on America/New_York (date-only “due within 24 hours”). Opt-outs by type still apply. No invented PHI.",
      "Job: POST/GET `/api/cron/customer-digest` with Bearer `CRON_SECRET`. Azure: Logic App (or Timer) every 15 minutes against the Web App. Optional GitHub Actions workflow if `PATH_APP_URL` + `PATH_CRON_SECRET` are set.",
      "No playbook resync. Hold from live until Alexander ships the major batch.",
    ],
  },
  {
    version: "1.14.3",
    date: "2026-09-16",
    summary:
      "Hotfix: Azure image build no longer fails TypeScript on a duplicate inviteUrl field in ActionState after auto-invite and slip/weekly merged.",
    highlights: [
      "src/actions/messages.ts ActionState keeps one inviteUrl / emailSkipped (auto customer invite) plus message / slipped / targetGoLiveDate (Record slip). Duplicate members from the #47 + #37 merge are gone.",
      "No schema migrate. Auto-invite and specialist slip / weekly meeting behavior unchanged.",
    ],
  },
  {
      version: "1.14.2",
      date: "2026-09-16",
      summary:
        "Specialists can record a go-live slip that actually saves, with a dedicated Record slip control and confirmation. Management gets a weekly-meeting roster of every active Implementation site with inline slip recording.",
      highlights: [
        "Project settings: Record slip is its own form (date and/or +N days, cause, optional note) with a confirmation banner. General Save no longer pretends a slip was recorded when only name/status/health changed. Moving target go-live on Save still writes a slip_event when the calendar day changes.",
        "Record slip uses `assertProjectWrite`. Covering SPECIALIST can record a slip on any unarchived site (v1.14.0 any-specialist). MEMBER still needs to be the lead or a non-observer member. Cause/note alone is still rejected. Open phase/task dates rescale on a real push.",
        "Prism → Weekly meeting (`/management/weekly`): standup list of open Implementation sites (site, lead, go-live, health, status, progress, days to go-live, last slip) with Record slip on each row. Analytics-excluded test/E2E rows are hidden unless toggled on. Weekly meeting stays OWNER/ADMIN/MANAGER.",
        "No schema migrate. PATH + Prism naming unchanged. Out of scope: wizard deep-links, real xlsx binaries.",
      ],
    },
  {
    version: "1.14.1",
    date: "2026-09-16",
    summary:
      "PATH auto-invites customer portal contacts when a site is set up or a contact is added for portal access, using the existing Resend set-password / magic-link path — no separate manual invite step on the common path.",
    highlights: [
      "Triggers: New customer (optional Portal contact), New project / turning Customer portal enabled on, adding a contact on the customer page or project Settings, adding an existing contact to a portal-enabled project. Dock WIP import and Prism import still never send invites.",
      "Email is the existing Resend invite (PATH-branded set-password link, one hour, implementation logistics only — never post patient information). With no RESEND_API_KEY the link is written to PASSWORD-RESET-LINK.txt the same way forgot-password works locally.",
      "Idempotent: a pending unused invite, an existing password, or a prior sign-in skips a repeat send. Staff Resend invite on the contact row force-mints a new link and emails it. Repeating the add-contact form does not spam.",
      "INTERNAL_EMAIL_DOMAINS (and the bootstrap owner address) cannot be provisioned as CUSTOMER portal users — customers are not staff. Existing staff addresses stay refused.",
      "No schema migrate. No playbook resync. PATH + Prism naming unchanged. Hold from live until Alexander ships. Out of scope: HubSpot-on-create, contact roles / Zoom booking, SSO.",
    ],
  },
  {
    version: "1.14.0",
    date: "2026-09-16",
    summary:
      "Any implementation specialist can open and work active sites without being the named primary assignee. Customer portal access is unchanged.",
    highlights: [
      "Authz (`src/lib/authz.ts`): SPECIALIST joins OWNER/ADMIN/MANAGER on canReadAllProjects / canWriteAllProjects, so covering specialists can open and edit WIP they do not lead.",
      "Primary specialist, RCM, and billing membership still drive playbook auto-assignment. MEMBER stays membership-scoped. Customers still only reach their own portal-enabled SHARED work.",
      "Leadership-only gates are unchanged: Portfolio / Prism / Forecast (`canSeePortfolio`), New project / New customer, hard-delete, and Templates.",
      "No schema migrate. No playbook resync. Client components must not import authz (it loads the Postgres client). PATH + Prism naming unchanged. Hold from live until Alexander ships the v1.14 batch.",
    ],
  },
  {
    version: "1.13.10",
    date: "2026-09-16",
    summary:
      "Customer view shows the same shared task comments the portal does, and template FILE downloads no longer 404 when the library blob is missing.",
    highlights: [
      "Staff Customer view / portal preview lists shared (non-internal) task comments the same way the customer portal does. Internal comments stay staff-only. Comment flags on Customer view lists match the portal.",
      "FILE attachments without a stored blob are not presented as downloads. Billing Questionnaire (and similar) hide the Click Here CTA until a library FILE with storage or a Link/Form URL is attached. Links & files, File library, and Templates show a missing-file state instead of a broken download.",
      "Staff note: upload the real Dock file from Templates → File library. Customers see that the file is not available yet. No invented xlsx or PHI binaries.",
      "No schema migrate. No playbook resync. Templates-only seed is not required for this slice (optional later if library placeholders need a refresh). Client comment/file helpers stay off the Postgres client. Out of scope: bulk Dock xlsx ingest, wizard deep-links, cross-specialist access, auto invite.",
    ],
  },
  {
    version: "1.13.9",
    date: "2026-09-16",
    summary:
      "Staff can exclude a test/E2E customer or project from Prism, portfolio, capacity, and go-live analytics without archiving, so stress-test data does not skew metrics.",
    highlights: [
      "Setting name: `excludeFromAnalytics` (Postgres `exclude_from_analytics`) on `customer_account` and `project`. Default false. A project is skipped when its own flag is on or its customer account is on.",
      "Staff toggle (label: Exclude from Prism / portfolio / capacity analytics) on New customer, the customer Reporting card, New project, project Settings, Add to roster, and Edit engagement.",
      "Reports that skip flagged rows the same way they skip `archivedAt`: Portfolio (`/reports`) counts and go-lives, dashboard portfolio stats, team capacity, weekly capacity forecast, Forecast+ load, Prism snapshot, Analysis completed sites / on-time / slips, go-live next-30, roster aggregates (`listEngagements`).",
      "Projects list, task hub, My Work, customer portal, and Customer view still show the site so E2E delivery works.",
      "Migration `0016_exclude_from_analytics`. No playbook resync. PATH + Prism naming unchanged.",
    ],
  },
  {
    version: "1.13.8",
    date: "2026-09-16",
    summary:
      "Dock-parity template expose/hide: new workspaces hide Configuration, Accessing Pimsy, Training, and later tabs until staff expose them; the customer portal and Customer view only show those tabs and link Discovery copy into real tasks.",
    highlights: [
      "Same SHARED / INTERNAL phase column as the portal already used (Dock eyelid). Kickoff + Discovery (and RCM kickoff / payer intake) start customer-visible. Site Configuration, Accessing Pimsy, Training, Billing, import, and later areas start hidden.",
      "Staff task list: Expose tab / Hide tab on each phase (also still on Settings). Completing a Dock “Expose the Configuration / Access / Training tab” reminder flips that live phase to SHARED.",
      "Customer portal: area names and Discovery informational copy link into the real tasks. Action items from a hidden tab do not appear. Staff Customer view has the same area nav so you can switch the tabs the customer can see.",
      "Canonical path playbooks lock after seed/migrate so “not available” junk is not edited into the live template. Duplicate to customize, or Unlock (owner/admin). Re-import: `npm run db:seed -- --templates-only` (replaces playbook rows; live projects keep their tasks). Existing WIP is not auto-hidden — use the eyelid.",
      "Migration `0015_template_locked` (`is_locked` on project_template; template_phase visibility for Dock defaults). PATH + Prism naming unchanged. Out of scope: wizard spreadsheet deep-links, cross-specialist access, auto invite, Billing/RCM connected tasks, HubSpot, multi booking URLs.",
    ],
  },
  {
    version: "1.13.7",
    date: "2026-09-16",
    summary:
      "File library accepts uploaded files and staff-pasted hyperlinks to online forms; both attach to playbook rows and live tasks, and open correctly on staff and portal surfaces.",
    highlights: [
      "Templates → File library: Add Link/Form (paste the real Dock / wizard / questionnaire URL) or Add file. Existing rows stay File vs Link/Form. No invented Storylane or Inbed URLs.",
      "Attach either type to a playbook task (Templates → Edit task) or a live task (Links & files → Attach from library). New workspaces clone both kinds.",
      "Links open the URL in a new tab (and the existing wizard-style popup when the task CTA is a form). Files download or open as before. Portal Links & files no longer treat a form URL as a broken file download.",
      "If a Clinical / Billing / Documentation form CTA has a staff-pasted library LINK, the blue button opens that URL instead of the placeholder sheet. Discovery Wizard is unchanged.",
      "No schema migrate (library_asset / file_asset already have kind FILE | LINK). No playbook resync. Client attachment UI imports labels/hrefs from a client-safe module — not `@/db` or the library server module (same class of webpack/Postgres bug as v1.13.6). Out of scope: live Dock API scrape of form URLs; bulk xlsx ingest.",
    ],
  },
  {
    version: "1.13.6",
    date: "2026-09-16",
    summary:
      "Hotfix: Azure production build no longer fails webpack by bundling Postgres (node:fs / net / tls) into the customer portal task list.",
    highlights: [
      "v1.13.5 portal task list imported pctComplete from the server rollup module, which pulled the Postgres client into the browser bundle. Deploy skipped; live PATH stayed on the previous image.",
      "Percentage helper lives in a client-safe module. The DB client and project-counter refresh are not imported from client components.",
      "No WIP resync. Task list UX from v1.13.5 is unchanged.",
    ],
  },
  {
    version: "1.13.5",
    date: "2026-09-15",
    summary:
      "Staff and portal task lists match Dock for day-to-day work: playbook descriptions on the row, simpler nested checklists, working upload/download, a clear Mark done checkbox, fast filter, and collapsible completed groups.",
    highlights: [
      "Task descriptions resolve from the Dock playbook catalog by title when the live row is blank or still has the old checkbox dump. No live WIP resync required. Optional `npm run db:seed -- --templates-only` persists catalog copy onto playbook rows for new workspaces.",
      "Master list: check the box to complete without opening the task. Nested specialist items stay on the list with less chrome. Training checklists render as checkboxes on the parent — not a separate “areas to cover” card on every task.",
      "Upload files and download → fill → resubmit work from the list (inline upload; file buttons use attached playbook sheets). Server actions accept the same 25 MB limit as storage. Browsers that send application/octet-stream for .xlsx/.pdf are no longer refused.",
      "Task detail: Mark done is at the top. Links & files move up on upload/download tasks. Empty checklist cards are gone.",
      "Filter (All / Open / Done / Customer / Mine) plus a search box. Completed parent groups collapse under “N completed” so finished work is not an infinite scroll.",
      "Portal area lists get the same filter, collapse, descriptions, checkbox, and working actions. PATH + Prism naming unchanged. Out of scope: template expose/hide tabs, wizard spreadsheet deep-links, cross-specialist access, auto invite.",
    ],
  },
  {
    version: "1.13.4",
    date: "2026-09-15",
    summary:
      "Specialists add or remove live tasks and sub-tasks without a Dock-style template editor; customers see kickoff/area content as presentation, with parent status only (not specialist nested checklists).",
    highlights: [
      "Staff project task list: Add task, Add sub-task, and Remove on the live project. Nested specialist work stays on the staff list (internal / yellow). Playbook authoring remains Templates (OWNER/ADMIN) — specialists do not get a free-text workspace template editor.",
      "New sub-tasks default to specialist/internal. The customer portal and staff Customer view show SHARED parent completion (e.g. User Setup done/not) plus customer-owned action items, not Create Users / User Codes style specialist children.",
      "Portal area tabs and Customer view present status, assignee, and in-progress — no editing chrome. Training checklist add/remove stays on Templates; live tasks still check items off.",
      "Removing a live task (and nested sub-tasks) does not change the playbook. No playbook seed/resync in this slice.",
    ],
  },
  {
    version: "1.13.3",
    date: "2026-09-15",
    summary:
      "Forecast+ and Add to roster can skip observed US federal holidays when projecting go-live, so Thanksgiving, Christmas, and New Year’s are not treated as work days.",
    highlights: [
      "Toggle default on: Account for US federal holidays. Off restores Prism-parity calendar math (discovery + 21d config + training, weekends still count).",
      "Holiday set is the standard US federal list on observed dates: New Year’s Day, MLK Day, Washington’s Birthday (Presidents Day), Memorial Day, Juneteenth, Independence Day, Labor Day, Columbus Day / Indigenous Peoples’ Day, Veterans Day, Thanksgiving, Christmas.",
      "The estimator walks the Prism formula days while skipping those holidays (including cascading days that become holidays after a push). Optimistic / Typical / Pessimistic and Add to roster all use the same window.",
      "Even-spread hrs/wk uses the holiday-adjusted kickoff → go-live span. Custom hrs/wk is unchanged.",
      "Preference is stored on the engagement’s Forecast+ scope (`project_scope.skip_us_federal_holidays`, default true). Migration `0014_skip_us_federal_holidays`.",
    ],
  },
  {
    version: "1.13.2",
    date: "2026-09-15",
    summary:
      "Forecast+ staff hours and projected go-live now match standalone Prism Forecast+ for the same scope (config weights + training in the total; discovery + 21d config + training calendar).",
    highlights: [
      "New project, Add to roster, and Edit engagement use Prism Forecast+ weights: 30 min/user, 25 min/form page, org 2h / billing 3h / other 2h, state compliance +2h, minimal org +10h, training 2.5h per session (counted in estimated staff time).",
      "Typical go-live is kickoff + 14d discovery + 21d config + training (8 sessions at 2/week → 30d including the 2-day buffer) = 65 calendar days. Optimistic / Typical / Pessimistic are discovery-responsiveness bands (10 / 14 / 21d), not past-site percentiles.",
      "Past completed sites still appear as a reference caption (P25 / median / P75 after SENSORI / MHC / LECHRIS exclusions). They no longer replace the Forecast+ date — that was why PATH showed ~52d / ~27h while Prism showed 65d / 61.2h on the TEST Implementation.",
      "Playbook template duration (e.g. 32 days) still scales task due dates when you commit a window; it is not the Forecast+ hour or go-live formula.",
      "Re-save an engagement or create a new project to refresh stored estimated hours. Existing roster rows keep their previous hour total until saved.",
    ],
  },
  {
    version: "1.13.1",
    date: "2026-09-15",
    summary:
      "PATH now matches live PWMI Dock task action buttons: blue Click Here / form / Upload files CTAs on Discovery (and the rest of the Implementation template), with the Discovery Wizard opening from Organization Details Form — not only Open/Download chips in Links & files.",
    highlights: [
      "Dock Task Actions (button dependencies) are first-class on the checklist row and the task, staff and portal. Live PWMI labels: Organization Details Form is blue Click Here → https://calm-mud-0fe119810.7.azurestaticapps.net/ (Discovery Wizard popup + Open in new tab). Clinical Workflows is Click Here to Submit Clinical Workflow Form. Billing Questionnaire is Click Here to Submit Billing Questionnaire. Billing spreadsheet, Submit Documents, logos, and letterhead are Upload files. Documentation & Forms is Open form. No invented Storylane or Dock form URLs.",
      "Clinical / Billing / Documentation native Dock forms have no public URL in this repo; PATH shows the Dock label and opens the playbook sheet (or Links & files) until Alexander pastes a URL. RCM intake still Click Here to download. Existing WIP shows the CTA from the task title before resync clones attachments.",
      "Resync backfills missing wizard LINKs, sheets, and PWMI button copy without deleting user uploads or staff notes. Does not call the Dock API. New workspaces inherit the same buttons from the playbook.",
      "Staff and customer portal task lists, phase lists, and task detail all show the CTA.",
      "PATH + Prism naming unchanged. Azure Cloud Shell: npm run db:seed -- --templates-only then npm run db:resync:playbook-from-dock -- --apply.",
    ],
  },
  {
    version: "1.13.0",
    date: "2026-09-15",
    summary:
      "PATH playbook tasks now mirror Dock Implementation: clickable discovery-resource buttons on the task, download → complete → upload copy for customer upload requests, training descriptions, default attachments, and a hang-free Azure resync that backfills existing WIP.",
    highlights: [
      "Discovery Wizard, billing sheets, and other Dock resources show as clickable Open / Download buttons on the live task (staff and portal) — same pattern as Dock, not buried only in description text.",
      "Customer upload-request tasks (billing questionnaire/spreadsheet, org/clinical forms, RCM intake) tell the practice to download the file, complete it, and upload the finished file back on this task. Specialist review tasks stay review-only.",
      "Template extras upsert Dock playbook copy onto matching titles: training descriptions include `- [ ]` areas to cover (plus first-class checklist items), Discovery Wizard as a LINK attachment, billing/clinical/org/RCM sheets. Editor extras and staff-authored descriptions are not wiped.",
      "`npm run db:resync:playbook-from-dock` dry-run then `--apply` backfills existing PATH playbooks (`set-description`, missing checklists, missing default files). Batch-loads extras, logs progress, 180s timeout (`--timeout-sec 0` to disable, `--limit` / `--only` to slice). Azure Cloud Shell: export DATABASE_URL from App Service. Does not call the Dock API or edit live Dock Spaces.",
      "New workspaces inherit those descriptions and attachments from the playbook automatically. Blank or stale training/attachment blurbs are filled; custom specialist notes are left alone. User uploads are never deleted.",
      "Playbook editor still supports Dock-style descriptions, nested tasks, add/remove training areas, and attach/detach library files with Open / Download. Duplicate / optional-areas / hub nav stay available.",
      "PATH + Prism naming unchanged. Live projects are not rewritten when a template changes — run the resync to bring existing WIP into parity.",
    ],
  },
  {
    version: "1.12.4",
    date: "2026-09-14",
    summary:
      "Add to roster projects go-live the way Prism Forecast+ did: Optimistic / Typical / Pessimistic from past completed sites, not a blank date field.",
    highlights: [
      "Prism → Engagements → Add to roster: pick Optimistic / Typical / Pessimistic. Recommended go-live (and even-spread hrs/wk) updates with kickoff, scope, and the selected band.",
      "Go-live bands are P25 / median / P75 of kickoff → actual duration on completed PATH / Prism-imported implementations. Same-tier history is preferred. Primary averages still skip SENSORI / MHC / LECHRIS (editable on Forecast).",
      "Caption explains the sample (e.g. based on N past standard sites) and shows the Forecast+ discovery-model days when history is used. Too few completed rows falls back to the 7 / 14 / 21-day discovery formula.",
      "Edit engagement has the same picker. Applying a scenario fills current go-live; a locked initial go-live still requires a slip if that date moves.",
      "Blank go-live on save now applies the selected scenario instead of storing null.",
    ],
  },
  {
    version: "1.12.3",
    date: "2026-09-14",
    summary:
      "PATH-native Onboarded checkbox hides a site’s overdue / upcoming-due tasks from staff overviews; historical sites with kickoff and go-live can mark remaining tasks complete on time.",
    highlights: [
      "About → Onboarded (staff with project write access: OWNER / ADMIN / MANAGER, and specialists who can already edit About). Default off. Project hub still shows every task; dashboard Needs Attention, My Work, and Portfolio overdue / upcoming-due rollups skip onboarded sites.",
      "PATH-only project flag. Customer portal About is unchanged.",
      "Settings danger zone: Complete historical tasks on time. Requires kickoff + go-live (or actual end) and a gate: COMPLETED, cancelled, archived, post go-live (actual go-live in the past), or Onboarded. Typed confirmation. Active WIP without that gate is refused.",
      "Ops: `npm run db:complete:historical-on-time` (dry-run) / `--apply` / `--project CODE`. Completes open tasks with completedAt on or before the due date, or spread evenly kickoff → go-live when dues are missing.",
      "Migration `0013_onboarded`: boolean `project.onboarded` default false.",
    ],
  },
  {
    version: "1.12.2",
    date: "2026-09-14",
    summary:
      "Dock template task attachments now clone onto matching PATH tasks: Discovery Wizard as a live LINK (not a description URL), billing questionnaire/spreadsheet placeholders, and resync that backfills WIP without deleting user uploads.",
    highlights: [
      "Default attachments are first-class file_asset rows on the task (kind LINK or FILE), copied from the file library when a playbook is materialized — including Dock WIP import, which previously copied titles only.",
      "Discovery Wizard is https://calm-mud-0fe119810.7.azurestaticapps.net/ on Guided Discovery / Workflow Guided Discovery (and Discovery worksheets). It is a clickable attachment, not a URL buried in the task description.",
      "Billing spreadsheet, billing questionnaire, clinical workflows sheet, organization details form, and RCM intake seed as placeholders. Drop real Dock files once in content/template-attachments/ (`npm run db:upload:template-attachments -- --apply`) or replace at Templates → File library. No invented PHI or fake xlsx bytes.",
      "`npm run db:resync:playbook-from-dock -- --apply` attaches missing defaults by task title. User-uploaded files stay. Same URL or library clone is not duplicated.",
      "Templates list/editor show default attachment chips so the playbook is auditable without opening every live site.",
      "Production data: keep **RAC and TANC** on the Dock WIP allowlist until Alexander consolidates. Transformation ANew / Redemption Alliance must not be pruned under either code. Do not auto-rename.",
    ],
  },
  {
    version: "1.12.1",
    date: "2026-09-14",
    summary:
      "Hotfix: Prism Engagements roster fills the content width without a horizontal scrollbar; Slip days is the sum of slip event days; Services is edit-form only.",
    highlights: [
      "Engagements list uses the full main column (no 1180px cap, no empty grey gutter) and a table-fixed grid so acronym, customer, and owners truncate instead of forcing a horizontal scroll at ~1280px+.",
      "Slip days is the total of slip_event.days for that site, not the count of slip events. Zero still shows a dash.",
      "Services is removed from the roster grid. Service-line checkboxes stay on Add to roster and Edit engagement (`/management/engagements/[id]`).",
    ],
  },
  {
    version: "1.12.0",
    date: "2026-09-14",
    summary:
      "Dock Implementation parity: prune only active non-Dock WIP (keep post go-live history), nested playbook resync, default Discovery/billing files, training area checklists, and a customer Learning Center grouped by topic.",
    highlights: [
      "Active-book prune: `npm run db:cleanup:non-dock` (dry-run; `--apply` to delete). Defaults to `content/dock-wip-allowlist.json` — Dock Implementation WIP as of 2026-09-14 (TANC, THS, CEDAR, …). Deletes active / pre-kickoff / pipeline WIP whose acronyms are not on that list. Always keeps completed / post go-live / archived sites for Forecast and Analysis. Dock test/draft spaces (MT Test, Test Dock, DRAFT Impl, …) are excluded unless Alexander allowlists them. Named staff never deleted. `--keep-prism-analytics` keeps pipeline-only extras.",
      "Azure Cloud Shell: copy DATABASE_URL from App Service Configuration (never invent it). Runbook: v1.12-DOCK-PARITY.md and azure/README.md.",
      "In-app delete warns on post go-live / LIVE sites so historical Prism/PATH rows are not wiped by mistake. Prefer archive or the non-Dock script for active WIP.",
      "Playbook nested tasks match the Dock Implementation template (phases → section tasks → subtasks). `npm run db:resync:playbook-from-dock` (dry-run / `--apply`) adds missing children by title without clearing DONE/IN_PROGRESS. Training 1 aliases the Dock combined title used on THS.",
      "Default attachments: Discovery Wizard is the live link https://calm-mud-0fe119810.7.azurestaticapps.net/ on Guided Discovery / Workflow Guided Discovery. Billing questionnaire is submit + upload files; Site Configuration reviews the Billing Questionnaire Data Sheet. Alexander replaces remaining binaries at Templates → File library (Azure Blob / app storage). No Dock credentials in repo.",
      "Training 1 checklists (THS sample, areas to cover): User Profile / Signature Capture, Provider Dashboard, Appointment Widget, Client Management (active, inactive, groups, favorites), Client Create / Term. Storylane walkthroughs attach as a LINK on the task — no guessed Storylane URL. Staff toggle; customers see SHARED items on the portal task.",
      "Customer Learning Center in the portal (`/portal/learn`): topic cards for Intro, Getting Started, Overview, Password Reset, Training Guide, Scheduling, Notes, Providers — searchable, titled, no blank embeds. Staff preview/curate at `/learning`. No PHI.",
    ],
  },
  {
    version: "1.11.3",
    date: "2026-09-14",
    summary:
      "Hotfix: Headroom card is a line chart — weekly billable load vs department capacity — instead of bars.",
    highlights: [
      "Load vs capacity on Staffing, Forecast, and Capacity is an SVG line: weekly billable load as a polyline, department cap as a dashed horizontal.",
      "Peak week is marked with a ring, a dot, and a Peak callout. Near-cap / over-cap coloring stays on the load line and points.",
      "Same data props (`weeks`, `capacityHours`, `peakWeekOf`) and y-scale as v1.11.2 (fixed plot height, +15% head). Week labels still show the day (Sep 14).",
      "No new charting library — inline SVG, same as the rest of the Headroom graphic.",
    ],
  },
  {
    version: "1.11.2",
    date: "2026-09-14",
    summary:
      "Hotfix: Forecast Headroom chart draws weekly load bars; team member cards show this-week / peak vs capacity; owners/admins/managers can delete a project or customer with typed confirmation.",
    highlights: [
      "Headroom bars use pixel heights on a fixed 160px track. Percentage heights inside a flex `items-end` row had collapsed to 0px (only the peak-week ring remained), which matched Alexander’s blank chart on live PATH.",
      "Team load cards always list rostered people with this-week hours, peak hours, and declared cap — same mapping on Staffing, Forecast, Team, and Capacity.",
      "Week labels keep the day (Sep 14) so the horizon is readable.",
      "Danger zone: delete project from project settings (type acronym or name). Deletes tasks, threads, slips, memberships, files via existing FK cascades. Archive remains for hiding without delete.",
      "Delete customer from the customer page (type name). Refuses if staff users are linked. Remaining projects require the “Also delete projects” checkbox. Portal contacts may be removed; named staff logins are never deleted.",
    ],
  },
  {
    version: "1.11.1",
    date: "2026-09-14",
    summary:
      "Hotfix: Portfolio and Waiting-on are separate working views again; demo/test clients and users can be removed from the live book; Prism Capacity/Forecast/Analysis charts and member cards for daily use.",
    highlights: [
      "Leadership → Portfolio is the delivery health report again (`/reports`). Waiting on is `/reports/waiting-on` (open SHARED threads). Prefix-matching no longer treats every /reports/* page as Portfolio.",
      "Idempotent cleanup: `npm run db:cleanup:demo` (dry-run) / `--apply`. Removes Riverbend/IMP-9001, other seed customers, demo.manager / demo.specialist, @example.com fixtures, GROK E2E / IMP-0004. Never touches named staff, playbooks, or imported WIP (BDMH, BHC, CCCCARE, CEDAR, …).",
      "Prism hub, Forecast, Team, Capacity, and Analysis now show headroom graphics, member load cards, and on-time rate bars — same forecast math, closer to standalone Prism.",
      "Seed default is templates-only. Local Nathan fixtures need `npm run db:seed -- --with-demo`. Live PATH should not re-seed demo logins.",
    ],
  },
  {
    version: "1.11.0",
    date: "2026-09-14",
    summary:
      "PATH is the Dock replacement; Prism (capacity, forecast, analysis) lives inside PATH. Standalone nice-rock is retired as the book of business. One-time Prism SQL/JSON import, Director/Pipeline morning snapshot API, add-to-roster, pipeline filter. No ongoing Prism SQL dual-write.",
    highlights: [
      "Product name: PATH (Plan · Assign · Track · Handoff). Prism stays the analytics module (Portfolio · Readiness · Insight · Staffing · Metrics) — sidebar section, Forecast, Analysis, Staffing hub.",
      "Staffing hub is the morning snapshot: this-week load, peak/hire-now, go-lives next 14 days, slips, pipeline.",
      "Add to roster (Forecast+ scope + Prism status) without waiting on a playbook; pipeline filter on the engagement list.",
      "Analysis now lists forecast vs actual per completed site (SENSORI / MHC / LECHRIS still excluded from primary averages by default).",
      "Kickoff / go-live / slip saves refresh Forecast weekly hours automatically (same even-spread model).",
      "One-time import: npm run db:dump:prism / db:import:prism (JSON dump + Azure Cloud Shell runbook). Idempotent by acronym / prism_team_id; WIP playbooks and demo logins are protected.",
      "Director / Pipeline routines: GET /api/prism/snapshot with PRISM_READ_API_KEY (or a Management session). Do not query Prism Azure SQL after cutover.",
      "Standalone Prism (nice-rock) can go read-only then dark after Alexander confirms the go/no-go checklist in v1.11-PRISM-CUTOVER.md.",
    ],
  },
  {
    version: "1.10.0",
    date: "2026-09-12",
    summary:
      "Management Forecast: weekly hours, peak week, department headroom, hire-now; capacity-exempt staff excluded from dept math; configurable Analysis exclusions (default SENSORI / MHC / LECHRIS). Native Postgres — Prism SQL dual-read is v1.11.",
    highlights: [
      "Staffing → Forecast is the daily Capacity / Forecast+ screen (OWNER / ADMIN / MANAGER only).",
      "Weekly hours from scoped estimates or custom hrs/wk across kickoff → current go-live; pipeline stays off the load.",
      "Peak week, this-week headroom, and a hire-now signal when peak billable load exceeds department capacity.",
      "Go-live slips dilute weekly hours unless the engagement has custom hrs/wk — same estimate, longer window.",
      "Capacity-exempt people still show personal load but are excluded from department headroom and hire-now.",
      "Analysis primary averages exclude SENSORI, MHC, and LECHRIS by default; the list is editable on Forecast.",
      "Forecast+ estimator weights are listed on the Forecast page (service-line hours, minutes, phase days).",
      "Customers never see Forecast. Specialists are redirected from Management. No Prism Azure SQL in this release.",
    ],
  },
  {
    version: "1.9.1",
    date: "2026-09-12",
    summary:
      "Hotfix: playbook editor shows newly added phases/tasks without remount; project-settings invite keeps a copyable link; Resend failure still returns the invite URL; duplicate RCM attach is rejected; director/manager roles default to Not assigned on create.",
    highlights: [
      "Playbook editor syncs phase/task order with the latest template so add no longer vanishes until remount.",
      "Project settings invite shows a copyable invite URL after success, matching the customer-page form.",
      "If Resend fails after the invite token is minted, staff still get `{ ok, inviteUrl, emailSkipped: true }`.",
      "Attaching RCM (path 4 / addRcmTrackToProject) is rejected when the project is already RCM_PRISM or has RCM tasks.",
      "New-site staffing: director/manager roles default to Not assigned; only Implementation Specialist (and T1/RCM specialist when already the pattern) auto-suggest.",
    ],
  },
  {
    version: "1.9.0",
    date: "2026-09-11",
    summary:
      "Editable playbooks (add/remove + drag-reorder phases and tasks); four site paths (EHR, EHR+RCM, RCM Legacy, Existing EHR+RCM/Prism); optional areas on create; per-project N/A; staffing roles with auto-assign and manager overview cards; staff-only Update History.",
    highlights: [
      "Templates are fully editable: add/remove tasks and phases, drag-and-drop reorder both.",
      "Four site paths: EHR only, EHR + RCM, Existing EHR + RCM Legacy (no Prism), Existing EHR + RCM (Prism data).",
      "Optional areas on create (import, ePrescribe, Inpatient/MAT, group notes, payroll).",
      "Per-project N/A on a task or a whole section — does not change the template.",
      "Staffing roles with auto-assign; managers/directors get a site overview card; task assignee stays editable.",
      "Staff-only Update History (`What's new`) so the team can see what shipped. Customers never see it.",
    ],
  },
  {
    version: "1.8.4",
    date: "2026-09-11",
    summary:
      "Needs Attention shows bold site acronym (hover full name); invite form layout fix + always-copyable invite link (Resend when keyed); project slip history with delete/cascade revert; staff Customer view preview mirroring portal.",
  },
  {
    version: "1.8.3",
    date: "2026-09-11",
    summary:
      "Staff logins (Alexander OWNER / Morgan specialist) with must-change password; Dock WIP import (15 sites, no contact invites); My Work grouped by customer→phase; lead pickers respect canLead (directors included).",
  },
  {
    version: "1.8.2",
    date: "2026-09-11",
    summary:
      "Fix slip +N days ignored when form default targetGoLiveDate round-trips ±1 day (UTC midnight vs noon / CT); slipDays now wins over same-form date noise.",
  },
  {
    version: "1.8.1",
    date: "2026-09-11",
    summary:
      "Timeline auto-schedule from Prism kickoff→go-live (create + management cascade); slips must push go-live (+days or new date) then rescale open work; Dock-style project roles SPECIALIST/RCM/BILLING_SUPPORT + Outlook staff seed.",
  },
  {
    version: "1.8.0",
    date: "2026-09-10",
    summary:
      "Management staffing + engagement edit (Prism manual parity); team flags (exempt/canLead/director); native Postgres — no Prism Azure SQL dual-write.",
  },
  {
    version: "1.7.0",
    date: "2026-09-10",
    summary:
      "About/site profile (staff edit + portal read-only); waiting-on threads with aging and portfolio WIP rollup; ROADMAP.md for Nathan/Dock replacement.",
  },
  {
    version: "1.6.4",
    date: "2026-09-10",
    summary:
      "Readable primary buttons (fixed global CSS color inherit); portal side Areas nav; tasks grouped by phase; timeline top with messages beside task list.",
  },
  {
    version: "1.6.3",
    date: "2026-09-10",
    summary:
      "Hide New project CTAs for specialists on dashboard and customer pages (create was already server-blocked).",
  },
  {
    version: "1.6.2",
    date: "2026-09-10",
    summary:
      "Specialists cannot create customers/projects; Dock section/subtask nesting; high-contrast primary buttons; portal task comment flags + persistent message box on the customer home screen.",
  },
  {
    version: "1.6.1",
    date: "2026-09-10",
    summary:
      "Nathan demo readiness: password-ready Management/Specialist/Customer logins, DEMO.md walkthrough, AA contrast fix for muted text, slightly larger base type, clearer sign-in version.",
  },
  {
    version: "1.6.0",
    date: "2026-08-26",
    summary:
      "Adds email+password sign-in and 'forgot password' recovery alongside magic links, plus everything needed to run this app on Azure (Docker image, Azure Blob file storage, and a one-command infrastructure setup).",
  },
  {
    version: "1.5.0",
    date: "2026-08-26",
    summary:
      "Applies the official PIMSY brand colors and logo throughout the app, sign-in page, and emails, replacing the placeholder blue and letter mark.",
  },
  {
    version: "1.4.0",
    date: "2026-08-26",
    summary:
      "Specialists now only see projects they're assigned to, not the whole portfolio. Templates moved to Owner/Admin only.",
  },
  {
    version: "1.3.0",
    date: "2026-08-25",
    summary:
      "Customer portal redesigned around tabs, one per phase, with per-phase visibility toggles and a new Recordings tab.",
  },
  {
    version: "1.2.0",
    date: "2026-08-25",
    summary:
      "Folds PRISM's scoping estimator, go-live forecasting, and analysis reporting into project creation, plus a one-time import of PRISM's historical book of business.",
  },
  {
    version: "1.1.0",
    date: "2026-08-24",
    summary:
      "Fixes a bug where nothing you changed was saved on the embedded database. Adds task-completion and attachment alerts, Outlook-ready email, and an optional Microsoft Teams feed.",
  },
  { version: "1.0.0", date: "2026-08-21", summary: "First build." },
];

/** Newest release — must match APP_VERSION. */
export function currentRelease(): ReleaseNote {
  const note = RELEASE_NOTES[0];
  if (!note) {
    throw new Error("RELEASE_NOTES is empty — add an entry when bumping APP_VERSION.");
  }
  return note;
}

/** Staff Update History source. Newest first. Customers never receive this list. */
export function staffUpdateHistory(): ReleaseNote[] {
  return RELEASE_NOTES;
}
