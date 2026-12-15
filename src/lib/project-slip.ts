/**
 * Persist a go-live slip: insert slip_event, audit, rescale open work.
 *
 * Shared by project Settings, Prism engagement edit, and the weekly-meeting
 * roster so the three UIs cannot diverge. A slip is a schedule push — cause
 * or note without a date move is rejected by `resolveSlipPush`.
 *
 * Server-only (Postgres). Do not import from `"use client"` files.
 */

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { projects, slipEvents, users } from "@/db/schema";
import { slipGoLiveBlocked } from "@/lib/path-config-rules";
import { audit } from "@/lib/audit";
import type { Actor } from "@/lib/authz";
import { serviceAuditMetadata } from "@/lib/service-key";
import { fmtDate, parseDateInput, toDateInput, utcCalendarDaysBetween, utcDayKey } from "@/lib/dates";
import { finalizeGoLiveDate, goLiveDirection } from "@/lib/go-live-weekday";
import { slipPersistencePlan } from "@/lib/capacity-phase";
import { resolveSlipPush, shouldCascadeReschedule, cascadeRescheduleProject } from "@/lib/project-timeline";

export type SlipSource = "settings" | "management" | "weekly" | "capacity" | "service";

export type ServiceSlipActor = { kind: "service" };
export type SlipActor = Actor | ServiceSlipActor;

export function isServiceSlipActor(actor: SlipActor): actor is ServiceSlipActor {
  return "kind" in actor && actor.kind === "service";
}

export type ResolvedSlip = {
  nextGoLive: Date;
  fromDate: Date;
  days: number;
  cause: "CUSTOMER" | "PIMSY" | null;
  note: string | null;
};

export function formatSlipRecordedMessage(days: number, fromDate: Date, toDate: Date): string {
  const sign = days > 0 ? "+" : "";
  return `Slip recorded: go-live moved ${sign}${days}d (${fmtDate(fromDate)} → ${fmtDate(toDate)}).`;
}

export const SLIP_REQUIRES_PUSH_ERROR =
  "A slip must push the go-live: enter a new target date or slip days (+N). Cause/note alone is not a slip.";

export function slipFieldsFromForm(formData: FormData): {
  requestedGoLive: Date | null;
  slipDaysRaw: string | undefined;
  slipCause: string | undefined;
  slipNote: string | undefined;
} {
  const targetGoLiveDate = formData.get("targetGoLiveDate")?.toString();
  return {
    requestedGoLive: targetGoLiveDate ? parseDateInput(targetGoLiveDate) : null,
    slipDaysRaw: formData.get("slipDays")?.toString(),
    slipCause: formData.get("slipCause")?.toString(),
    slipNote: formData.get("slipNote")?.toString(),
  };
}

/** Insert the slip event and write the audit row. Callers rescale dates. */
export async function commitGoLiveSlip(opts: {
  actor: SlipActor;
  project: {
    id: string;
    code: string;
  };
  slip: ResolvedSlip;
  source: SlipSource;
  /** False records the event and leaves target go-live where it is. */
  goLiveApplied?: boolean;
  /** Present only for the service key. Tags the audit row as service:grok-bot. */
  serviceAudit?: { route: string; changedFields: string[] };
}): Promise<string> {
  const { actor, project, slip, source } = opts;
  const goLiveApplied = opts.goLiveApplied !== false;
  const service = isServiceSlipActor(actor);

  const [row] = await db
    .insert(slipEvents)
    .values({
      projectId: project.id,
      fromDate: slip.fromDate,
      toDate: slip.nextGoLive,
      days: slip.days,
      cause: slip.cause,
      note: slip.note,
      goLiveApplied,
      createdById: service ? null : actor.id,
    })
    .returning({ id: slipEvents.id });
  if (!row) throw new Error("slip insert returned no id");

  try {
    const { notifyGoLiveSlip } = await import("@/lib/run-site-alerts");
    await notifyGoLiveSlip({
      projectId: project.id,
      acronym: project.code,
      slipId: row.id,
      days: slip.days,
      fromDate: slip.fromDate,
      toDate: slip.nextGoLive,
    });
  } catch (err) {
    console.error("site alert for slip failed", err);
  }

  await audit({
    actor: service ? null : actor,
    action: "project.go_live.slipped",
    entityType: "project",
    entityId: project.id,
    summary: goLiveApplied
      ? `${project.code}: go-live moved ${slip.days > 0 ? "+" : ""}${slip.days}d`
      : `${project.code}: slip recorded, go-live unchanged`,
    metadata: service
      ? serviceAuditMetadata(opts.serviceAudit?.route ?? "POST /api/service/slips", opts.serviceAudit?.changedFields ?? ["targetGoLiveDate"], {
          days: slip.days,
          cause: slip.cause,
          source,
          goLiveApplied,
          slipId: row.id,
        })
      : { days: slip.days, cause: slip.cause, source, goLiveApplied },
  });
  return row.id;
}

/**
 * Dedicated Record-slip path: resolve, require a real push, persist go-live +
 * event + cascade. Used by Settings and the weekly-meeting roster.
 */
export async function applyRequiredProjectSlip(opts: {
  actor: SlipActor;
  projectId: string;
  requestedGoLive: Date | null;
  slipDaysRaw: string | undefined;
  slipCause: string | undefined;
  slipNote: string | undefined;
  source: SlipSource;
  /** Present only for the service key. */
  serviceAudit?: { route: string; changedFields: string[] };
  /**
   * Capacity / Record slip. Default true so older callers still move the date.
   * The Record slip form always sends an explicit choice.
   */
  approveGoLive?: boolean;
  /** Snap weekends, and prefer Monday when the push came from +N days. */
  weekdayGoLive?: boolean;
  preferMonday?: boolean;
}): Promise<
  | { ok: false; error: string }
  | {
      ok: true;
      slipped: true;
      nextGoLive: Date;
      days: number;
      message: string;
      targetGoLiveDate: string;
      slipId: string;
    }
> {
  const project = await db.query.projects.findFirst({
    where: eq(projects.id, opts.projectId),
  });
  if (!project || project.archivedAt) {
    return { ok: false, error: "Project not found." };
  }

  const previousGoLive = project.targetGoLiveDate ? new Date(project.targetGoLiveDate) : null;
  const slip = resolveSlipPush({
    currentGoLive: previousGoLive,
    requestedGoLive: opts.requestedGoLive ?? previousGoLive,
    slipDaysRaw: opts.slipDaysRaw,
    slipCause: opts.slipCause,
    slipNote: opts.slipNote,
  });
  if (!slip.ok) return { ok: false, error: slip.error };
  if (!slip.slipped) {
    return { ok: false, error: SLIP_REQUIRES_PUSH_ERROR };
  }

  let nextGoLive = slip.nextGoLive;
  let days = slip.days;
  let snapNote: string | null = null;
  if (opts.weekdayGoLive) {
    const direction = goLiveDirection(slip.fromDate, nextGoLive);
    const finalized = finalizeGoLiveDate(nextGoLive, {
      preferMonday: Boolean(opts.preferMonday) && direction === "later",
      direction,
    });
    if (utcDayKey(finalized.date) !== utcDayKey(nextGoLive)) {
      nextGoLive = finalized.date;
      days = utcCalendarDaysBetween(slip.fromDate, nextGoLive);
      snapNote = finalized.snapNote;
    }
  }
  if (days === 0) {
    return { ok: false, error: "That date does not move the go-live." };
  }

  const approveGoLive = opts.approveGoLive !== false;
  // The service key is the allowlisted integration for routine slip updates.
  // It is not a staff director, and this does not change the director rule in the UI.
  if (!isServiceSlipActor(opts.actor)) {
    const approver = await db.query.users.findFirst({
      where: eq(users.id, opts.actor.id),
      columns: { isDirector: true, role: true },
    });
    if (
      slipGoLiveBlocked({
        days,
        approveGoLive,
        role: approver?.role ?? opts.actor.role,
        isDirector: approver?.isDirector === true,
      })
    ) {
      return { ok: false, error: "A director has to approve this slip." };
    }
  }

  const plan = slipPersistencePlan(approveGoLive);
  const kickoff = project.startDate ? new Date(project.startDate) : null;

  if (plan.updateGoLive) {
    await db
      .update(projects)
      .set({
        targetGoLiveDate: nextGoLive,
        ...(project.initialGoLiveDate === null ? { initialGoLiveDate: nextGoLive } : {}),
        updatedAt: new Date(),
      })
      .where(eq(projects.id, opts.projectId));

    const cascadePlan = shouldCascadeReschedule({
      previousKickoff: kickoff,
      previousGoLive,
      nextKickoff: kickoff,
      nextGoLive,
    });
    if (cascadePlan.cascade && cascadePlan.next) {
      await cascadeRescheduleProject({
        projectId: project.id,
        templateId: project.templateId,
        previous: cascadePlan.previous,
        next: cascadePlan.next,
      });
    }
  }

  const slipId = await commitGoLiveSlip({
    actor: opts.actor,
    project: {
      id: project.id,
      code: project.code,
    },
    slip: {
      nextGoLive,
      fromDate: slip.fromDate,
      days,
      cause: slip.cause,
      note: slip.note,
    },
    source: opts.source,
    goLiveApplied: plan.goLiveApplied,
    serviceAudit: opts.serviceAudit,
  });

  const storedGoLive = plan.updateGoLive ? nextGoLive : (previousGoLive ?? nextGoLive);
  const message = plan.updateGoLive
    ? [formatSlipRecordedMessage(days, slip.fromDate, nextGoLive), snapNote].filter(Boolean).join(" ")
    : [`Slip recorded. Go-live stayed ${fmtDate(slip.fromDate)}.`, snapNote].filter(Boolean).join(" ");

  return {
    ok: true,
    slipped: true,
    nextGoLive: storedGoLive,
    days,
    message,
    targetGoLiveDate: toDateInput(storedGoLive),
    slipId,
  };
}
