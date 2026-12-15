/**
 * Which site alerts to send. Pure: no database. The daily job and the slip
 * hook both use these keys so the same event is not sent twice.
 */

import type { NotificationType } from "@/db/schema";
import { daysUntilGoLive, type DockSiteStatus, type DockSiteStatusKind } from "@/lib/dock-site-status";
import { chicagoDayKey } from "@/lib/dates";

export const GO_LIVE_SOON_DAYS = 7;
export const HANDOFF_DUE_DAYS = 3;
export const DOCK_WAITING_DAYS = 2;

export type PlannedSiteAlert = {
  dedupeKey: string;
  type: NotificationType;
  projectId: string;
  title: string;
  body: string;
  linkUrl: string;
};

export function siteLink(projectId: string): string {
  return `/projects/${projectId}`;
}

export function statusChangeAlert(input: {
  projectId: string;
  acronym: string;
  previous: DockSiteStatusKind | null;
  next: DockSiteStatus;
  asOf: Date;
}): { alert: PlannedSiteAlert | null; record: DockSiteStatusKind } {
  const record = input.next.kind;
  const turning = record === "at-risk" || record === "needs-attention";
  if (input.previous == null || input.previous === record || !turning) {
    return { alert: null, record };
  }
  const day = chicagoDayKey(input.asOf);
  return {
    record,
    alert: {
      dedupeKey: `status:${input.projectId}:${input.previous}->${record}:${day}`,
      type: "SITE_STATUS_CHANGED",
      projectId: input.projectId,
      title: `${input.acronym} is ${input.next.label}`,
      body: input.next.reason,
      linkUrl: siteLink(input.projectId),
    },
  };
}

export function goLiveSoonAlert(input: {
  projectId: string;
  acronym: string;
  goLiveDay: string | null;
  asOf: Date;
}): PlannedSiteAlert | null {
  const days = daysUntilGoLive(input.goLiveDay, input.asOf);
  if (days !== GO_LIVE_SOON_DAYS || !input.goLiveDay) return null;
  return {
    dedupeKey: `go-live-soon:${input.projectId}:${input.goLiveDay}`,
    type: "GO_LIVE_SOON",
    projectId: input.projectId,
    title: `${input.acronym} goes live in 7 days`,
    body: `Go-live is ${input.goLiveDay}.`,
    linkUrl: siteLink(input.projectId),
  };
}

export function handoffDueAlert(input: {
  projectId: string;
  acronym: string;
  handoffDay: string | null;
  /** Completed engagements are already handed off. */
  completed: boolean;
  asOf: Date;
}): PlannedSiteAlert | null {
  if (input.completed || !input.handoffDay) return null;
  const days = daysUntilGoLive(input.handoffDay, input.asOf);
  if (days == null || days > HANDOFF_DUE_DAYS) return null;
  const when = days < 0 ? `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} past handoff` : days === 0 ? "handoff today" : `${days} ${days === 1 ? "day" : "days"} to handoff`;
  return {
    dedupeKey: `handoff-due:${input.projectId}:${input.handoffDay}`,
    type: "HANDOFF_DUE",
    projectId: input.projectId,
    title: `${input.acronym} handoff is ${days < 0 ? "past due" : "due soon"}`,
    body: when,
    linkUrl: siteLink(input.projectId),
  };
}

/** Age in days. A `Nd` activity label wins. Otherwise the first morning we saw the thread. */
export function dockThreadAgeDays(input: {
  lastActivity: string | null;
  firstSeenDay: string | null;
  asOf: Date;
}): number | null {
  const labeled = /^(\d+)\s*d$/i.exec(input.lastActivity?.trim() ?? "");
  if (labeled) return Number(labeled[1]);
  if (!input.firstSeenDay) return null;
  const until = daysUntilGoLive(input.firstSeenDay, input.asOf);
  if (until == null) return null;
  if (until > 0) return 0;
  return Math.abs(until);
}

export function threadWaitingTooLong(ageDays: number | null): boolean {
  return ageDays != null && ageDays > DOCK_WAITING_DAYS;
}

export function dockWaitingAlert(input: {
  projectId: string;
  acronym: string;
  titles: string[];
  asOf: Date;
}): PlannedSiteAlert | null {
  if (input.titles.length === 0) return null;
  const day = chicagoDayKey(input.asOf);
  const listed = input.titles.slice(0, 3).join("; ");
  const extra = input.titles.length > 3 ? ` +${input.titles.length - 3} more` : "";
  return {
    dedupeKey: `dock-wait:${input.projectId}:${day}`,
    type: "DOCK_THREAD_WAITING",
    projectId: input.projectId,
    title: `${input.acronym} is waiting on PIMSY in Dock`,
    body: `${listed}${extra}`,
    linkUrl: siteLink(input.projectId),
  };
}

export function goLiveSlipAlert(input: {
  projectId: string;
  acronym: string;
  slipId: string;
  days: number;
  fromLabel: string;
  toLabel: string;
}): PlannedSiteAlert {
  const sign = input.days > 0 ? "+" : "";
  return {
    dedupeKey: `slip:${input.slipId}`,
    type: "GO_LIVE_SLIP",
    projectId: input.projectId,
    title: `${input.acronym} go-live moved ${sign}${input.days}d`,
    body: `${input.fromLabel} → ${input.toLabel}`,
    linkUrl: siteLink(input.projectId),
  };
}
