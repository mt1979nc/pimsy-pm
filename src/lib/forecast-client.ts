/**
 * A client added on Forecast is one implementation engagement.
 * The Roster lists that project. This file decides what to write and when an
 * existing row is enough. It does not change how a handoff date is classified.
 */

import { acronymKey } from "@/lib/prism-dump";
import { isPrismStatus, mapPrismStatusToEnums, type PrismStatus } from "@/lib/prism-status";
import { isRosterHandedOff } from "@/lib/roster-view";

/** Stored on engagements created from Forecast or Add to roster. */
export const FORECAST_ROSTER_DESCRIPTION =
  "Added to the Prism roster in PATH. Playbook can be attached later from New project.";

export type ForecastClientPlan = {
  acronym: string;
  accountName: string;
  prismStatus: PrismStatus;
  projectStatus: "NOT_STARTED" | "IN_PROGRESS";
  customerStatus: "PROSPECT" | "ONBOARDING";
};

export function forecastCustomerSlug(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return slug || "client";
}

/** Default status is pipeline: on the Active roster, off weekly department hours. */
export function planForecastClient(input: {
  acronym: string;
  accountName: string;
  prismStatus?: string | null;
}): ForecastClientPlan | { error: string } {
  const acronym = acronymKey(input.acronym);
  const accountName = input.accountName.trim();
  if (!/^[A-Z0-9][A-Z0-9-]{1,19}$/.test(acronym)) {
    return { error: "Acronym must be 2–20 letters/numbers (e.g. CEDAR)." };
  }
  if (!accountName) return { error: "Customer name is required." };
  const requested = (input.prismStatus ?? "").trim() || "pipeline";
  if (!isPrismStatus(requested)) return { error: "Status is not one of the configured statuses." };
  const mapped = mapPrismStatusToEnums(requested);
  return {
    acronym,
    accountName,
    prismStatus: requested,
    projectStatus: mapped.projectStatus,
    customerStatus: mapped.customerStatus,
  };
}

export type ForecastEngagementMatch = {
  id: string;
  code: string;
  prismClientId: string | null;
  crmAcronym: string | null;
  archivedAt: Date | string | null;
  type: string;
  status: string;
  customerStatus?: string | null;
  currentPhase?: string | null;
  capacityHandoffOn?: Date | string | null;
  prismStatus?: string | null;
  startDate?: Date | string | null;
};

export function engagementMatchesAcronym(acronym: string, row: ForecastEngagementMatch): boolean {
  const key = acronymKey(acronym);
  if (!key) return false;
  return (
    acronymKey(row.code) === key ||
    acronymKey(row.prismClientId) === key ||
    acronymKey(row.crmAcronym) === key
  );
}

/** True when this row would show on the Roster Active tab. Classification is handoff date or Completed. */
export function isActiveRosterEngagement(row: ForecastEngagementMatch, asOf: Date = new Date()): boolean {
  if (row.archivedAt) return false;
  if (row.type !== "IMPLEMENTATION") return false;
  if (row.status === "CANCELLED") return false;
  return !isRosterHandedOff(
    { projectStatus: row.status, capacityHandoffOn: row.capacityHandoffOn },
    asOf,
  );
}

export function findForecastEngagementMatch(
  acronym: string,
  rows: readonly ForecastEngagementMatch[],
  asOf: Date = new Date(),
): { kind: "reuse"; id: string } | { kind: "blocked"; error: string } | { kind: "none" } {
  const hits = rows.filter((row) => engagementMatchesAcronym(acronym, row));
  const active = hits.find((row) => isActiveRosterEngagement(row, asOf));
  if (active) return { kind: "reuse", id: active.id };
  const blocker = hits[0];
  if (!blocker) return { kind: "none" };
  return { kind: "blocked", error: blockedForecastClientMessage(acronymKey(acronym), blocker, asOf) };
}

export function blockedForecastClientMessage(
  acronym: string,
  row: ForecastEngagementMatch,
  asOf: Date = new Date(),
): string {
  if (row.archivedAt) return `${acronym} is archived, so it stays off the roster.`;
  if (row.status === "CANCELLED") return `${acronym} was cancelled, so it stays off the roster.`;
  if (isRosterHandedOff({ projectStatus: row.status, capacityHandoffOn: row.capacityHandoffOn }, asOf)) {
    return `${acronym} is already handed off, so it stays off the Active roster.`;
  }
  return `${acronym} is already on the roster and is not on the Active tab.`;
}
