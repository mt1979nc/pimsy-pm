/**
 * Daily site alerts, plus the slip hook. In-app always. Email and Teams
 * follow the recipient's alert preferences.
 */

import { and, eq, inArray, isNull, ne } from "drizzle-orm";

import { db } from "@/db";
import { dockThreadFirstSeen, projects, siteAlertFires, siteAlertState, users } from "@/db/schema";
import { findDockScrapeSite } from "@/lib/dock-panel";
import { loadDockDeliveryBoard } from "@/lib/dock-delivery-store";
import { chicagoDayKey, fmtDate, toDateInput } from "@/lib/dates";
import { dockSiteStatus, type DockSiteStatusKind } from "@/lib/dock-site-status";
import { isRemovedFromCapacity } from "@/lib/capacity-handoff";
import { getOrgSettings, shouldEmail } from "@/lib/notification-prefs";
import { notify } from "@/lib/notify";
import { resolveSiteAlertRecipientIds } from "@/lib/site-alert-recipients";
import {
  dockThreadAgeDays,
  dockWaitingAlert,
  goLiveSlipAlert,
  goLiveSoonAlert,
  handoffDueAlert,
  statusChangeAlert,
  threadWaitingTooLong,
  type PlannedSiteAlert,
} from "@/lib/site-alerts";

export type SiteAlertRunResult = {
  checked: number;
  sent: number;
  skipped: number;
};

async function claim(alert: PlannedSiteAlert): Promise<boolean> {
  const inserted = await db
    .insert(siteAlertFires)
    .values({ dedupeKey: alert.dedupeKey, projectId: alert.projectId, type: alert.type })
    .onConflictDoNothing()
    .returning({ dedupeKey: siteAlertFires.dedupeKey });
  return inserted.length > 0;
}

async function deliver(alert: PlannedSiteAlert, recipientIds: string[]) {
  if (!(await claim(alert))) return false;
  const org = await getOrgSettings();
  const recipients = await db.query.users.findMany({
    where: inArray(users.id, recipientIds),
    columns: { id: true, role: true, notificationPrefs: true },
  });
  const teams = recipients.some((person) => shouldEmail(person, alert.type, org));
  await notify({
    userIds: recipientIds,
    type: alert.type,
    title: alert.title,
    body: alert.body,
    linkUrl: alert.linkUrl,
    ctaLabel: "Open the site",
    email: true,
    teams,
    teamsTone: alert.type === "SITE_STATUS_CHANGED" || alert.type === "HANDOFF_DUE" ? "attention" : "warning",
    projectId: alert.projectId,
  });
  return true;
}

export async function sendPlannedSiteAlert(alert: PlannedSiteAlert): Promise<boolean> {
  const recipientIds = await resolveSiteAlertRecipientIds();
  if (recipientIds.length === 0) return false;
  return deliver(alert, recipientIds);
}

export async function runDailySiteAlerts(asOf = new Date()): Promise<SiteAlertRunResult> {
  const result: SiteAlertRunResult = { checked: 0, sent: 0, skipped: 0 };
  const recipientIds = await resolveSiteAlertRecipientIds();
  const dock = await loadDockDeliveryBoard(asOf);
  const scrape = dock?.rows ?? [];
  const today = chicagoDayKey(asOf);

  const rows = await db.query.projects.findMany({
    where: and(isNull(projects.archivedAt), eq(projects.type, "IMPLEMENTATION"), ne(projects.status, "CANCELLED")),
    columns: {
      id: true,
      code: true,
      name: true,
      status: true,
      crmAcronym: true,
      prismClientId: true,
      targetGoLiveDate: true,
      capacityHandoffOn: true,
    },
  });
  const states = await db.query.siteAlertState.findMany();
  const previous = new Map(states.map((row) => [row.projectId, row.lastStatus]));
  const seen = await db.query.dockThreadFirstSeen.findMany();
  const firstSeen = new Map(seen.map((row) => [row.dockThreadKey, row.firstSeenOn]));

  const waitingByProject = new Map<string, { acronym: string; titles: string[] }>();

  for (const project of rows) {
    result.checked += 1;
    const acronym = project.crmAcronym || project.prismClientId || project.code;
    const goLiveDay = toDateInput(project.targetGoLiveDate) || null;
    const handoffDay = toDateInput(project.capacityHandoffOn) || null;
    const handedOff = project.status === "COMPLETED" || isRemovedFromCapacity(project.capacityHandoffOn, asOf);
    const hit = findDockScrapeSite([project.crmAcronym, project.code], scrape);
    const waitingOnPimsy = hit
      ? Math.max(
          hit.threads.filter((thread) => thread.waitingOn === "pimsy").length,
          hit.waitingOnPimsy,
        )
      : 0;
    const status = dockSiteStatus({
      goLiveDay,
      handedOff,
      dock: hit ? { overdueTaskCount: hit.overdueTaskCount, waitingOnPimsy } : null,
      asOf,
    });
    const change = statusChangeAlert({
      projectId: project.id,
      acronym,
      previous: knownStatus(previous.get(project.id)),
      next: status,
      asOf,
    });
    await db
      .insert(siteAlertState)
      .values({ projectId: project.id, lastStatus: change.record, updatedAt: asOf })
      .onConflictDoUpdate({
        target: siteAlertState.projectId,
        set: { lastStatus: change.record, updatedAt: asOf },
      });

    const planned = [
      change.alert,
      goLiveSoonAlert({ projectId: project.id, acronym, goLiveDay, asOf }),
      handoffDueAlert({
        projectId: project.id,
        acronym,
        handoffDay,
        completed: project.status === "COMPLETED",
        asOf,
      }),
    ].filter((alert): alert is NonNullable<typeof alert> => alert != null);

    if (hit) {
      const titles: string[] = [];
      for (const thread of hit.threads) {
        if (thread.waitingOn !== "pimsy") continue;
        const age = dockThreadAgeDays({
          lastActivity: thread.lastActivity,
          firstSeenDay: firstSeen.get(thread.key) ?? null,
          asOf,
        });
        if (!firstSeen.has(thread.key)) {
          firstSeen.set(thread.key, today);
          await db
            .insert(dockThreadFirstSeen)
            .values({ dockThreadKey: thread.key, acronym: hit.acronym, firstSeenOn: today })
            .onConflictDoNothing();
        }
        if (threadWaitingTooLong(age)) titles.push(thread.title);
      }
      if (titles.length > 0) waitingByProject.set(project.id, { acronym, titles });
    }

    for (const alert of planned) {
      if (recipientIds.length === 0) {
        result.skipped += 1;
        continue;
      }
      if (await deliver(alert, recipientIds)) result.sent += 1;
      else result.skipped += 1;
    }
  }

  for (const [projectId, bucket] of waitingByProject) {
    const alert = dockWaitingAlert({ projectId, acronym: bucket.acronym, titles: bucket.titles, asOf });
    if (!alert || recipientIds.length === 0) continue;
    if (await deliver(alert, recipientIds)) result.sent += 1;
    else result.skipped += 1;
  }

  return result;
}

function knownStatus(value: string | undefined): DockSiteStatusKind | null {
  if (value === "at-risk" || value === "needs-attention" || value === "on-track" || value === "no-dock-data") {
    return value;
  }
  return null;
}

export async function notifyGoLiveSlip(input: {
  projectId: string;
  acronym: string;
  slipId: string;
  days: number;
  fromDate: Date;
  toDate: Date;
}): Promise<void> {
  const alert = goLiveSlipAlert({
    projectId: input.projectId,
    acronym: input.acronym,
    slipId: input.slipId,
    days: input.days,
    fromLabel: fmtDate(input.fromDate),
    toLabel: fmtDate(input.toDate),
  });
  await sendPlannedSiteAlert(alert);
}
