import { describe, expect, it } from "vitest";

import {
  DOCK_AT_RISK_DAYS,
  dockSiteStatus,
  formatDockAsOf,
  summarizeDockStatuses,
} from "@/lib/dock-site-status";

/** Noon in Chicago on Dec 15, 2026 (CST, UTC-6). */
const AS_OF = new Date("2026-12-15T18:00:00Z");

function status(overrides: Partial<Parameters<typeof dockSiteStatus>[0]> = {}) {
  return dockSiteStatus({
    goLiveDay: "2027-03-02",
    handedOff: false,
    dock: { overdueTaskCount: 0, waitingOnPimsy: 0 },
    asOf: AS_OF,
    ...overrides,
  });
}

describe("dock site status", () => {
  it("keeps the soon window in one constant", () => {
    expect(DOCK_AT_RISK_DAYS).toBe(14);
  });

  it("marks a past go-live At risk until handoff, even with no Dock row", () => {
    const open = status({ goLiveDay: "2026-12-01", dock: null });
    expect(open.kind).toBe("at-risk");
    expect(open.label).toBe("At risk");
    expect(open.reason).toBe("14 days past go-live");

    const handed = status({ goLiveDay: "2026-12-01", dock: null, handedOff: true });
    expect(handed.kind).toBe("no-dock-data");
    expect(handed.reason).toBe("14 days past go-live");
  });

  it("marks a site At risk when go-live is within 14 days and work is overdue", () => {
    const onTheLine = status({
      goLiveDay: "2026-12-29",
      dock: { overdueTaskCount: 3, waitingOnPimsy: 0 },
    });
    expect(onTheLine.kind).toBe("at-risk");
    expect(onTheLine.reason).toBe("3 overdue · 14 days to go-live");

    const today = status({
      goLiveDay: "2026-12-15",
      dock: { overdueTaskCount: 1, waitingOnPimsy: 0 },
    });
    expect(today.kind).toBe("at-risk");
    expect(today.reason).toBe("1 overdue · go-live today");

    const later = status({
      goLiveDay: "2026-12-30",
      dock: { overdueTaskCount: 3, waitingOnPimsy: 0 },
    });
    expect(later.kind).toBe("needs-attention");
    expect(later.reason).toBe("3 overdue · 15 days to go-live");
  });

  it("treats a missing overdue count as zero and leaves it out of the reason", () => {
    const waiting = status({
      goLiveDay: "2027-01-06",
      dock: { overdueTaskCount: null, waitingOnPimsy: 2 },
    });
    expect(waiting.kind).toBe("needs-attention");
    expect(waiting.label).toBe("Needs attention");
    expect(waiting.reason).toBe("2 waiting on us · 22 days to go-live");
    expect(waiting.reason).not.toMatch(/overdue/);
  });

  it("is On track when Dock is quiet, and No Dock data when the snapshot has no row", () => {
    const quiet = status({ goLiveDay: "2027-03-02" });
    expect(quiet.kind).toBe("on-track");
    expect(quiet.label).toBe("On track");
    expect(quiet.reason).toBe("77 days to go-live");

    const missing = status({ goLiveDay: "2027-04-14", dock: null });
    expect(missing.kind).toBe("no-dock-data");
    expect(missing.label).toBe("No Dock data");
    expect(missing.reason).toBe("120 days to go-live");
  });

  it("counts At risk and Needs attention for a card header", () => {
    expect(
      summarizeDockStatuses(["at-risk", "needs-attention", "on-track", "at-risk", "no-dock-data"]),
    ).toEqual({ atRisk: 2, needsAttention: 1 });
  });

  it("prints the snapshot time in Central Time", () => {
    expect(formatDockAsOf("2026-12-15T15:15:00Z")).toBe("Dock data as of Dec 15, 9:15 AM CT");
  });
});
