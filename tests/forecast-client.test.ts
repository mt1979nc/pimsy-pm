import { describe, expect, it } from "vitest";

import {
  blockedForecastClientMessage,
  findForecastEngagementMatch,
  forecastCustomerSlug,
  isActiveRosterEngagement,
  planForecastClient,
  type ForecastEngagementMatch,
} from "@/lib/forecast-client";
import { viewRosterRows, type RosterQuery, type RosterViewRow } from "@/lib/roster-view";

const asOf = new Date("2026-12-14T15:00:00Z");
const activeQuery: RosterQuery = { q: "", owner: "", status: "all", stage: "active", sort: null, dir: "asc" };

function match(partial: Partial<ForecastEngagementMatch> & Pick<ForecastEngagementMatch, "id" | "code">): ForecastEngagementMatch {
  return {
    prismClientId: partial.code,
    crmAcronym: partial.code,
    archivedAt: null,
    type: "IMPLEMENTATION",
    status: "NOT_STARTED",
    customerStatus: "PROSPECT",
    currentPhase: null,
    capacityHandoffOn: null,
    prismStatus: "pipeline",
    startDate: null,
    ...partial,
  };
}

function rosterRow(partial: Partial<RosterViewRow> & Pick<RosterViewRow, "id">): RosterViewRow {
  return {
    acronym: partial.id,
    customerName: partial.id,
    name: partial.id,
    leadId: null,
    coLeadId: null,
    thirdSpecialistId: null,
    leadName: null,
    coLeadName: null,
    thirdSpecialistName: null,
    userCount: null,
    locationCount: null,
    complexityTier: null,
    displayHours: null,
    startDate: null,
    initialGoLiveDate: null,
    targetGoLiveDate: "2020-01-01",
    effectivePrismStatus: "pipeline",
    slipDays: 0,
    projectStatus: "NOT_STARTED",
    customerStatus: "PROSPECT",
    currentPhase: null,
    capacityHandoffOn: null,
    ...partial,
  };
}

describe("forecast client plan", () => {
  it("plans a pipeline client that stays on the Active roster without a lead", () => {
    const plan = planForecastClient({ acronym: "cedar", accountName: "Cedar Health" });
    expect(plan).toMatchObject({
      acronym: "CEDAR",
      accountName: "Cedar Health",
      prismStatus: "pipeline",
      projectStatus: "NOT_STARTED",
      customerStatus: "PROSPECT",
    });
    if ("error" in plan) throw new Error(plan.error);
    const visible = viewRosterRows(
      [
        rosterRow({
          id: plan.acronym,
          acronym: plan.acronym,
          customerName: plan.accountName,
          effectivePrismStatus: plan.prismStatus,
          projectStatus: plan.projectStatus,
          customerStatus: plan.customerStatus,
        }),
      ],
      activeQuery,
      asOf,
    );
    expect(visible.map((row) => row.id)).toEqual(["CEDAR"]);
  });

  it("keeps pre-kickoff on Active even when go-live is already past", () => {
    const plan = planForecastClient({
      acronym: "NORTH",
      accountName: "North Clinic",
      prismStatus: "pre-kickoff",
    });
    if ("error" in plan) throw new Error(plan.error);
    expect(plan.customerStatus).not.toBe("LIVE");
    const visible = viewRosterRows(
      [
        rosterRow({
          id: "NORTH",
          effectivePrismStatus: "pre-kickoff",
          projectStatus: plan.projectStatus,
          customerStatus: plan.customerStatus,
          leadId: null,
          targetGoLiveDate: "2026-01-01",
        }),
      ],
      activeQuery,
      asOf,
    );
    expect(visible.map((row) => row.id)).toEqual(["NORTH"]);
  });

  it("rejects a blank name and a short acronym", () => {
    expect(planForecastClient({ acronym: "A", accountName: "A Clinic" })).toEqual({
      error: "Acronym must be 2–20 letters/numbers (e.g. CEDAR).",
    });
    expect(planForecastClient({ acronym: "OK", accountName: "  " })).toEqual({
      error: "Customer name is required.",
    });
  });
});

describe("forecast engagement match", () => {
  it("reuses an open pipeline engagement and does not treat an archived row as that client", () => {
    const rows = [
      match({ id: "archived", code: "CEDAR", archivedAt: "2026-01-01", status: "COMPLETED" }),
      match({ id: "open", code: "CEDAR", prismStatus: "pipeline" }),
    ];
    expect(findForecastEngagementMatch("cedar", rows, asOf)).toEqual({ kind: "reuse", id: "open" });
  });

  it("blocks a second engagement when the acronym is archived or already handed off", () => {
    const archived = match({ id: "old", code: "OLD", archivedAt: new Date("2026-02-01"), status: "COMPLETED" });
    expect(findForecastEngagementMatch("OLD", [archived], asOf)).toEqual({
      kind: "blocked",
      error: blockedForecastClientMessage("OLD", archived),
    });
    const done = match({ id: "done", code: "DONE", status: "COMPLETED", customerStatus: "LIVE", prismStatus: "active" });
    expect(findForecastEngagementMatch("DONE", [done], asOf).kind).toBe("blocked");
  });

  it("keeps a live or complete-phase site on Active when no handoff date is set", () => {
    const live = match({
      id: "live",
      code: "LIVECO",
      status: "IN_PROGRESS",
      customerStatus: "LIVE",
      currentPhase: "complete",
      prismStatus: "active",
    });
    expect(isActiveRosterEngagement(live, asOf)).toBe(true);
    expect(findForecastEngagementMatch("LIVECO", [live], asOf)).toEqual({ kind: "reuse", id: "live" });
  });

  it("slugs a customer name", () => {
    expect(forecastCustomerSlug("Cedar Health")).toBe("cedar-health");
  });
});

