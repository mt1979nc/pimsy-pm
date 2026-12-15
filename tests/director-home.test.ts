import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { directorMoreLinks } from "@/lib/director-nav";
import { dockPanelLines, DOCK_PANEL_DROPPED, DOCK_PANEL_EMPTY, findDockScrapeSite } from "@/lib/dock-panel";
import { isDirectorHomeRole, staffHomeHref } from "@/lib/day-to-day";
import {
  belongsOnMySites,
  belongsOnNewSites,
  daysLeftLabel,
  groupMySites,
  mySitePeople,
  mySitePhaseLabel,
  mySiteStatusLabel,
  presentMySite,
  type MySiteSource,
} from "@/lib/my-sites";
import { staffSidebarSections } from "@/lib/staff-sidebar";

const AS_OF = new Date("2026-12-15T18:00:00Z");

function source(overrides: Partial<MySiteSource> = {}): MySiteSource {
  return {
    id: "north",
    siteName: "North Clinic",
    acronym: "NORTH",
    phase: "config",
    goLive: "2027-03-02",
    status: "active",
    handoff: "2027-04-06",
    projectStatus: "IN_PROGRESS",
    effectivePrismStatus: "active",
    leadId: "a",
    leadName: "Specialist A",
    coLeadId: null,
    coLeadName: null,
    thirdId: null,
    thirdName: null,
    dockLines: [],
    ...overrides,
  };
}

describe("director home", () => {
  const originalArchive = process.env.PATH_ARCHIVED_MODULES;
  const originalDay = process.env.PATH_DAY_TO_DAY;

  afterEach(() => {
    if (originalArchive === undefined) delete process.env.PATH_ARCHIVED_MODULES;
    else process.env.PATH_ARCHIVED_MODULES = originalArchive;
    if (originalDay === undefined) delete process.env.PATH_DAY_TO_DAY;
    else process.env.PATH_DAY_TO_DAY = originalDay;
  });

  it("gives directors three sidebar links and leaves other roles alone", () => {
    delete process.env.PATH_ARCHIVED_MODULES;
    delete process.env.PATH_DAY_TO_DAY;
    const director = staffSidebarSections({
      unread: 2,
      showPortfolio: true,
      showTemplates: true,
      showDayToDay: false,
      showArchivedModules: false,
      simpleDirector: true,
    });
    expect(director).toHaveLength(1);
    expect(director[0]?.plain).toBe(true);
    expect(director[0]?.items.map((item) => item.label)).toEqual(["My sites", "New sites", "Settings"]);
    expect(director[0]?.items.map((item) => item.href)).toEqual(["/my-sites", "/new-sites", "/settings"]);

    const specialist = staffSidebarSections({
      unread: 0,
      showPortfolio: false,
      showTemplates: false,
      showDayToDay: false,
      showArchivedModules: false,
    });
    expect(specialist.flatMap((section) => section.items.map((item) => item.href))).toEqual(["/settings"]);
    expect(staffHomeHref("SPECIALIST")).toBe("/settings");
    expect(staffHomeHref("CAPACITY_VIEWER")).not.toBe("/my-sites");
    expect(isDirectorHomeRole("OWNER")).toBe(true);
    expect(isDirectorHomeRole("SPECIALIST")).toBe(false);
  });

  it("keeps every previous director page on More, at the same URL", () => {
    delete process.env.PATH_ARCHIVED_MODULES;
    const hrefs = directorMoreLinks({
      showDayToDay: false,
      showTemplates: false,
      showArchivedModules: false,
    }).map((item) => item.href);
    expect(hrefs).toEqual([
      "/management",
      "/management/forecast",
      "/management/engagements/new",
      "/management/capacity",
      "/management/team",
      "/management/engagements",
      "/management/analysis",
      "/management/dock-delivery",
    ]);
    expect(hrefs).not.toContain("/settings");
    expect(hrefs).not.toContain("/dashboard");

    process.env.PATH_ARCHIVED_MODULES = "1";
    process.env.PATH_DAY_TO_DAY = "1";
    const restored = directorMoreLinks({
      showDayToDay: true,
      showTemplates: true,
      showArchivedModules: true,
    }).map((item) => item.href);
    for (const href of [
      "/dashboard",
      "/my-work",
      "/inbox",
      "/projects",
      "/customers",
      "/reports/waiting-on",
      "/reports",
      "/admin",
      "/management/executive",
      "/management/weekly",
      "/templates",
      "/library",
      "/learning",
      "/updates",
      "/management/engagements",
    ]) {
      expect(restored).toContain(href);
    }
  });

  it("groups active sites by the lead and filters a co-lead into their own list", () => {
    const north = presentMySite(source(), AS_OF);
    const south = presentMySite(
      source({
        id: "south",
        siteName: "South Clinic",
        acronym: "SOUTH",
        phase: null,
        goLive: "2026-12-01",
        status: "stalled",
        handoff: null,
        leadId: "b",
        leadName: "Specialist B",
        coLeadId: "a",
        coLeadName: "Specialist A",
      }),
      AS_OF,
    );
    const rows = [north, south];
    const people = mySitePeople(rows, [
      source(),
      source({
        id: "south",
        leadId: "b",
        leadName: "Specialist B",
        coLeadId: "a",
        coLeadName: "Specialist A",
      }),
    ]);
    const everyone = groupMySites(rows, "", people);
    expect(everyone.map((group) => group.name)).toEqual(["Specialist A", "Specialist B"]);
    expect(everyone[0]?.rows.map((row) => row.acronym)).toEqual(["NORTH"]);
    expect(groupMySites(rows, "a", people).flatMap((group) => group.rows.map((row) => row.acronym))).toEqual([
      "SOUTH",
      "NORTH",
    ]);
    expect(north.phase).toBe("Setup");
    expect(north.status).toBe("On track");
    expect(north.daysLeft).toBe("77");
    expect(north.handoff).toBe("Apr 6, 2027");
    expect(south.phase).toBe("Not set");
    expect(south.status).toBe("Stuck");
    expect(south.daysLeft).toBe("14 late");
    expect(south.daysTone).toBe("late");
    expect(mySitePhaseLabel("pregolive")).toBe("Almost live");
    expect(mySiteStatusLabel("pre-kickoff")).toBe("Not started");
    expect(mySiteStatusLabel("custom", { custom: "Custom label" })).toBe("Custom label");
  });

  it("keeps pipeline on New sites and handed-off sites off both simple lists", () => {
    expect(
      belongsOnMySites({ projectStatus: "IN_PROGRESS", capacityHandoffOn: null, effectivePrismStatus: "active" }, AS_OF),
    ).toBe(true);
    expect(
      belongsOnMySites(
        { projectStatus: "IN_PROGRESS", capacityHandoffOn: null, effectivePrismStatus: "pipeline" },
        AS_OF,
      ),
    ).toBe(false);
    expect(
      belongsOnNewSites(
        { projectStatus: "NOT_STARTED", capacityHandoffOn: null, effectivePrismStatus: "pipeline" },
        AS_OF,
      ),
    ).toBe(true);
    expect(
      belongsOnMySites(
        { projectStatus: "COMPLETED", capacityHandoffOn: null, effectivePrismStatus: "active" },
        AS_OF,
      ),
    ).toBe(false);
    expect(
      belongsOnNewSites(
        { projectStatus: "IN_PROGRESS", capacityHandoffOn: "2026-12-15", effectivePrismStatus: "pipeline" },
        AS_OF,
      ),
    ).toBe(false);
    expect(daysLeftLabel("2027-01-06", AS_OF)).toEqual({ text: "22", tone: "soon" });
    expect(daysLeftLabel(null, AS_OF)).toEqual({ text: "—", tone: "none" });
  });
});

describe("Dock panel from the morning scrape", () => {
  it("keeps late tasks and a thread link, and drops the two lines the scrape does not store", () => {
    expect(DOCK_PANEL_DROPPED).toEqual(["Tasks done", "Customer last opened"]);
    expect(DOCK_PANEL_EMPTY).toBe("No Dock data yet");
    const lines = dockPanelLines({
      acronym: "NORTH",
      overdueTaskCount: 3,
      threads: [
        { url: null },
        { url: "https://pimsyehr.dock.us/spaces/abc" },
      ],
    });
    expect(lines).toEqual([
      { kind: "late", label: "Late tasks", count: 3 },
      { kind: "open", label: "Open in Dock", href: "https://pimsyehr.dock.us/spaces/abc" },
    ]);
    expect(dockPanelLines({ acronym: "NORTH", overdueTaskCount: 0, threads: [] })).toEqual([
      { kind: "late", label: "Late tasks", count: 0 },
    ]);
    expect(dockPanelLines({ acronym: "NORTH", overdueTaskCount: null, threads: [{ url: "not a url" }] })).toEqual(
      [],
    );
    expect(dockPanelLines(null)).toEqual([]);
    expect(
      findDockScrapeSite(
        ["NORTH", "IMP-1"],
        [
          { acronym: "imp-1", overdueTaskCount: 1 },
          { acronym: "north", overdueTaskCount: 4 },
        ],
      )?.overdueTaskCount,
    ).toBe(4);
    const files = [
      "src/lib/dock-panel.ts",
      "src/lib/my-sites.ts",
      "src/lib/director-nav.ts",
      "src/app/(app)/my-sites/page.tsx",
      "src/app/(app)/my-sites/my-sites-board.tsx",
      "src/app/(app)/new-sites/page.tsx",
    ];
    const source = files.map((file) => readFileSync(resolve(process.cwd(), file), "utf8")).join("\n");
    expect(source).not.toMatch(/DOCK_API_KEY/);
    expect(source).not.toMatch(/api\.dock\.us/);
    expect(source).not.toMatch(/taskProgress|lastContactView/);
  });
});
