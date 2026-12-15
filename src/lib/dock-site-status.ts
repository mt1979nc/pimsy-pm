/**
 * Read-time status for a site on My sites. Later alerts can call the same
 * function. It does not write, and it does not call the Dock API.
 *
 * The morning scrape match is the caller's job (same acronym match as the
 * Dock panel). Unknown overdue (null) counts as zero and is left out of the
 * reason.
 */

import { chicagoDayKey } from "@/lib/dates";

/** Go-live this many calendar days out, or sooner, plus overdue work, is At risk. */
export const DOCK_AT_RISK_DAYS = 14;

export type DockSiteStatusKind = "at-risk" | "needs-attention" | "on-track" | "no-dock-data";

export type DockSiteStatusLabel = "At risk" | "Needs attention" | "On track" | "No Dock data";

export type DockStatusFacts = {
  overdueTaskCount: number | null;
  /** Open threads waiting on PIMSY. */
  waitingOnPimsy: number;
};

export type DockSiteStatusInput = {
  /** `YYYY-MM-DD`, or null when PATH has no go-live. */
  goLiveDay: string | null;
  /** True when the handoff date has arrived. A past go-live is not At risk then. */
  handedOff: boolean;
  /** Null when the latest snapshot has no row for this site. */
  dock: DockStatusFacts | null;
  asOf: Date;
};

export type DockSiteStatus = {
  kind: DockSiteStatusKind;
  label: DockSiteStatusLabel;
  reason: string;
};

const LABELS: Record<DockSiteStatusKind, DockSiteStatusLabel> = {
  "at-risk": "At risk",
  "needs-attention": "Needs attention",
  "on-track": "On track",
  "no-dock-data": "No Dock data",
};

function dayNumber(day: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const value = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(value) ? value / 86400000 : null;
}

/** Calendar days from today in America/Chicago to the go-live day. Negative means past. */
export function daysUntilGoLive(goLiveDay: string | null, asOf: Date): number | null {
  if (!goLiveDay) return null;
  const go = dayNumber(goLiveDay);
  const today = dayNumber(chicagoDayKey(asOf));
  if (go == null || today == null) return null;
  return go - today;
}

function overdueCount(dock: DockStatusFacts | null): number {
  const value = dock?.overdueTaskCount;
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
  return 0;
}

function waitingCount(dock: DockStatusFacts | null): number {
  const value = dock?.waitingOnPimsy ?? 0;
  if (!Number.isFinite(value) || value <= 0) return 0;
  return value;
}

function reasonText(input: {
  overdue: number;
  waiting: number;
  days: number | null;
}): string {
  const parts: string[] = [];
  if (input.overdue > 0) {
    parts.push(`${input.overdue} overdue`);
  }
  if (input.waiting > 0) {
    parts.push(`${input.waiting} waiting on us`);
  }
  if (input.days != null) {
    if (input.days > 0) {
      parts.push(`${input.days} ${input.days === 1 ? "day" : "days"} to go-live`);
    } else if (input.days === 0) {
      parts.push("go-live today");
    } else {
      const past = Math.abs(input.days);
      parts.push(`${past} ${past === 1 ? "day" : "days"} past go-live`);
    }
  }
  return parts.join(" · ");
}

export function dockSiteStatus(input: DockSiteStatusInput): DockSiteStatus {
  const hasDock = input.dock != null;
  const overdue = overdueCount(input.dock);
  const waiting = waitingCount(input.dock);
  const days = daysUntilGoLive(input.goLiveDay, input.asOf);
  const goLivePassed = days != null && days < 0 && !input.handedOff;
  const dueSoon = days != null && days >= 0 && days <= DOCK_AT_RISK_DAYS;
  const soonAndLate = hasDock && dueSoon && overdue > 0;

  let kind: DockSiteStatusKind;
  if (goLivePassed || soonAndLate) kind = "at-risk";
  else if (hasDock && (overdue > 0 || waiting > 0)) kind = "needs-attention";
  else if (hasDock) kind = "on-track";
  else kind = "no-dock-data";

  return {
    kind,
    label: LABELS[kind],
    reason: reasonText({ overdue, waiting, days }),
  };
}

export function summarizeDockStatuses(kinds: readonly DockSiteStatusKind[]): {
  atRisk: number;
  needsAttention: number;
} {
  let atRisk = 0;
  let needsAttention = 0;
  for (const kind of kinds) {
    if (kind === "at-risk") atRisk += 1;
    else if (kind === "needs-attention") needsAttention += 1;
  }
  return { atRisk, needsAttention };
}

/** "Dock data as of Dec 15, 9:15 AM CT". */
export function formatDockAsOf(retrievedAt: string | Date): string {
  const date = retrievedAt instanceof Date ? retrievedAt : new Date(retrievedAt);
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return `Dock data as of ${formatted} CT`;
}
