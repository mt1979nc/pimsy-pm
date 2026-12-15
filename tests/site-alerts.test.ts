import { describe, expect, it } from "vitest";

import { dockSiteStatus } from "@/lib/dock-site-status";
import { ALERT_TYPES, builtInDefaults, resolvePrefs, shouldEmail, typesFor } from "@/lib/notification-prefs";
import {
  dockThreadAgeDays,
  dockWaitingAlert,
  goLiveSlipAlert,
  goLiveSoonAlert,
  handoffDueAlert,
  statusChangeAlert,
  threadWaitingTooLong,
} from "@/lib/site-alerts";

const asOf = new Date("2026-12-15T18:00:00Z");

describe("site alert rules", () => {
  it("records the first status and alerts only when it turns", () => {
    const atRisk = dockSiteStatus({
      goLiveDay: "2026-12-01",
      handedOff: false,
      dock: null,
      asOf,
    });
    const first = statusChangeAlert({
      projectId: "p1",
      acronym: "SOUTH",
      previous: null,
      next: atRisk,
      asOf,
    });
    expect(first.alert).toBeNull();
    expect(first.record).toBe("at-risk");

    const again = statusChangeAlert({
      projectId: "p1",
      acronym: "SOUTH",
      previous: "at-risk",
      next: atRisk,
      asOf,
    });
    expect(again.alert).toBeNull();

    const turned = statusChangeAlert({
      projectId: "p1",
      acronym: "SOUTH",
      previous: "on-track",
      next: atRisk,
      asOf,
    });
    expect(turned.alert?.type).toBe("SITE_STATUS_CHANGED");
    expect(turned.alert?.title).toMatch(/SOUTH is At risk/);
    expect(turned.alert?.body).toMatch(/past go-live/);
    expect(turned.alert?.linkUrl).toBe("/projects/p1");
    expect(turned.alert?.dedupeKey).toBe("status:p1:on-track->at-risk:2026-12-15");
  });

  it("alerts when go-live is exactly 7 days away", () => {
    const hit = goLiveSoonAlert({ projectId: "p1", acronym: "NORTH", goLiveDay: "2026-12-22", asOf });
    expect(hit?.type).toBe("GO_LIVE_SOON");
    expect(hit?.dedupeKey).toBe("go-live-soon:p1:2026-12-22");
    expect(goLiveSoonAlert({ projectId: "p1", acronym: "NORTH", goLiveDay: "2026-12-21", asOf })).toBeNull();
    expect(goLiveSoonAlert({ projectId: "p1", acronym: "NORTH", goLiveDay: "2026-12-23", asOf })).toBeNull();
  });

  it("alerts for a handoff within 3 days or already past, unless the site is completed", () => {
    const soon = handoffDueAlert({
      projectId: "p1",
      acronym: "RIDGE",
      handoffDay: "2026-12-18",
      completed: false,
      asOf,
    });
    expect(soon?.type).toBe("HANDOFF_DUE");
    expect(soon?.dedupeKey).toBe("handoff-due:p1:2026-12-18");

    const past = handoffDueAlert({
      projectId: "p1",
      acronym: "RIDGE",
      handoffDay: "2026-12-10",
      completed: false,
      asOf,
    });
    expect(past?.body).toMatch(/past handoff/);

    expect(
      handoffDueAlert({
        projectId: "p1",
        acronym: "RIDGE",
        handoffDay: "2026-12-10",
        completed: true,
        asOf,
      }),
    ).toBeNull();
    expect(
      handoffDueAlert({
        projectId: "p1",
        acronym: "RIDGE",
        handoffDay: "2026-12-19",
        completed: false,
        asOf,
      }),
    ).toBeNull();
  });

  it("treats a Dock thread as waiting after more than 2 days", () => {
    expect(dockThreadAgeDays({ lastActivity: "3d", firstSeenDay: null, asOf })).toBe(3);
    expect(threadWaitingTooLong(3)).toBe(true);
    expect(threadWaitingTooLong(dockThreadAgeDays({ lastActivity: "2d", firstSeenDay: null, asOf }))).toBe(false);
    expect(dockThreadAgeDays({ lastActivity: "15h", firstSeenDay: "2026-12-12", asOf })).toBe(3);
    expect(dockThreadAgeDays({ lastActivity: "15h", firstSeenDay: "2026-12-15", asOf })).toBe(0);
    expect(dockThreadAgeDays({ lastActivity: "15h", firstSeenDay: null, asOf })).toBeNull();

    const alert = dockWaitingAlert({
      projectId: "p1",
      acronym: "NORTH",
      titles: ["Kickoff notes"],
      asOf,
    });
    expect(alert?.type).toBe("DOCK_THREAD_WAITING");
    expect(alert?.dedupeKey).toBe("dock-wait:p1:2026-12-15");
    expect(alert?.body).toBe("Kickoff notes");
    expect(dockWaitingAlert({ projectId: "p1", acronym: "NORTH", titles: [], asOf })).toBeNull();
  });

  it("keys a slip alert to the slip row", () => {
    const alert = goLiveSlipAlert({
      projectId: "p1",
      acronym: "WEST",
      slipId: "slip-9",
      days: 14,
      fromLabel: "Dec 1",
      toLabel: "Dec 15",
    });
    expect(alert.dedupeKey).toBe("slip:slip-9");
    expect(alert.type).toBe("GO_LIVE_SLIP");
    expect(alert.linkUrl).toBe("/projects/p1");
  });

  it("puts the new types on the staff list with the email defaults", () => {
    const staff = typesFor("staff").map((type) => type.type);
    const customer = typesFor("customer").map((type) => type.type);
    for (const type of ["SITE_STATUS_CHANGED", "GO_LIVE_SOON", "DOCK_THREAD_WAITING", "GO_LIVE_SLIP", "HANDOFF_DUE"]) {
      expect(staff).toContain(type);
      expect(customer).not.toContain(type);
    }
    const defaults = builtInDefaults("staff");
    expect(defaults.types.SITE_STATUS_CHANGED).toBe(true);
    expect(defaults.types.GO_LIVE_SLIP).toBe(true);
    expect(defaults.types.HANDOFF_DUE).toBe(true);
    expect(defaults.types.GO_LIVE_SOON).toBe(false);
    expect(defaults.types.DOCK_THREAD_WAITING).toBe(false);
    expect(shouldEmail({ role: "OWNER" }, "GO_LIVE_SOON", { emailEnabled: true, staffDefaults: defaults })).toBe(false);
    expect(shouldEmail({ role: "OWNER" }, "GO_LIVE_SLIP", { emailEnabled: true, staffDefaults: defaults })).toBe(true);
    expect(ALERT_TYPES.filter((type) => type.type === "SITE_STATUS_CHANGED")[0]?.label).toBe("Site needs a look");

    const storedBefore = builtInDefaults("staff");
    delete storedBefore.types.GO_LIVE_SOON;
    delete storedBefore.types.DOCK_THREAD_WAITING;
    const shown = resolvePrefs({ role: "OWNER" }, { staffDefaults: storedBefore });
    expect(shown.types.GO_LIVE_SOON).toBe(false);
    expect(shown.types.DOCK_THREAD_WAITING).toBe(false);
    expect(shown.types.HANDOFF_DUE).toBe(true);
  });
});
