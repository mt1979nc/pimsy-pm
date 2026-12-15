/**
 * Service-key writes. Site fields, slips, and comments only.
 * Deletes are not implemented. User, role, settings, and auth rows are not written.
 */

import { and, eq, isNull, ne, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { customerAccounts, projects, slipEvents, taskComments, tasks } from "@/db/schema";
import { parseExpectedArr } from "@/lib/ceo-book";
import { parseDateInput, toDateInput } from "@/lib/dates";
import {
  CUSTOMER_LOCK_FIELDS,
  PROJECT_LOCK_FIELDS,
  acronymColumns,
  acronymKey,
  changedDetailFields,
  detailText,
  nextPathManagedFields,
} from "@/lib/detail-locks";
import { revalidatePrismSurfaces } from "@/lib/prism-surfaces";
import { applyRequiredProjectSlip } from "@/lib/project-slip";
import { SERVICE_ACTOR } from "@/lib/service-actor-label";
import { auditServiceWrite } from "@/lib/service-audit";
import { isServiceId } from "@/lib/service-http";
import { getServiceSite } from "@/lib/service-reads";
import { type SitePatch, parseSitePatch } from "@/lib/service-site-patch";

type Fail = { ok: false; status: number; error: string };
type Ok<T> = { ok: true; status: number; body: T };

const SLIP_FIELDS = ["projectId", "targetGoLiveDate", "slipDays", "cause", "note", "approveGoLive"] as const;
const SLIP_PATCH_FIELDS = ["cause", "note"] as const;
const COMMENT_FIELDS = ["taskId", "body", "visibility"] as const;
const COMMENT_PATCH_FIELDS = ["body", "visibility"] as const;

function unknownFields(body: Record<string, unknown>, allowed: readonly string[]): string[] {
  return Object.keys(body).filter((key) => !allowed.includes(key)).sort();
}

export async function applyServiceSitePatch(
  projectId: string,
  body: Record<string, unknown>,
): Promise<Fail | Ok<{ changedFields: string[]; site: NonNullable<Awaited<ReturnType<typeof getServiceSite>>> }>> {
  const parsed = parseSitePatch(body);
  if (!parsed.ok) return { ok: false, status: 400, error: parsed.error };

  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
    with: { customerAccount: true },
  });
  if (!project || project.archivedAt) return { ok: false, status: 404, error: "Site not found." };

  const patch = parsed.patch;
  const customerKeys = [
    "name",
    "practiceType",
    "website",
    "phone",
    "city",
    "state",
    "priorSystem",
    "seatCount",
    "logoUrl",
    "status",
  ] as const;
  const touchesCustomer = customerKeys.some((key) => key in patch);
  const customer = project.customerAccount;
  if (touchesCustomer && !customer) {
    return { ok: false, status: 400, error: "This site has no customer record for those fields." };
  }

  let arr: string | null | undefined;
  if ("expectedArr" in patch) {
    if (patch.expectedArr == null) arr = null;
    else {
      const parsedArr = parseExpectedArr(patch.expectedArr);
      if (!parsedArr.ok) return { ok: false, status: 400, error: parsedArr.error };
      arr = parsedArr.value;
    }
  }

  const contractDate = dateOrNull(patch, "contractDate", project.contractDate);
  const capacityHandoffOn = dateOrNull(patch, "capacityHandoffOn", project.capacityHandoffOn);
  if (contractDate instanceof Error) return { ok: false, status: 400, error: contractDate.message };
  if (capacityHandoffOn instanceof Error) return { ok: false, status: 400, error: capacityHandoffOn.message };

  let acronymPatch: ReturnType<typeof acronymColumns> | null = null;
  if (patch.acronym) {
    const key = acronymKey(patch.acronym);
    const clash = await db.query.projects.findFirst({
      where: and(
        isNull(projects.archivedAt),
        ne(projects.id, project.id),
        or(
          sql`upper(${projects.code}) = ${key}`,
          sql`upper(${projects.crmAcronym}) = ${key}`,
          sql`upper(${projects.prismClientId}) = ${key}`,
        ),
      ),
      columns: { id: true },
    });
    if (clash) return { ok: false, status: 409, error: "That acronym is already in use." };
    const codeClash = await db.query.projects.findFirst({
      where: and(ne(projects.id, project.id), sql`upper(${projects.code}) = ${key}`),
      columns: { id: true },
    });
    acronymPatch = acronymColumns({
      code: project.code,
      crmAcronym: project.crmAcronym,
      prismClientId: project.prismClientId,
      next: patch.acronym,
      codeTaken: Boolean(codeClash),
    });
  }

  const customerChanged: string[] = [];
  const projectChanged: string[] = [];
  const customerSet: Record<string, unknown> = {};
  const projectSet: Record<string, unknown> = {};

  if (customer && touchesCustomer) {
    const before = {
      name: detailText(customer.name),
      practiceType: detailText(customer.practiceType),
      website: detailText(customer.website),
      phone: detailText(customer.phone),
      city: detailText(customer.city),
      state: detailText(customer.state),
      priorSystem: detailText(customer.priorSystem),
      seatCount: customer.seatCount == null ? "" : String(customer.seatCount),
      logoUrl: detailText(customer.logoUrl),
      status: detailText(customer.status),
    };
    const after = { ...before };
    if (patch.name !== undefined) after.name = patch.name;
    if ("practiceType" in patch) after.practiceType = detailText(patch.practiceType);
    if ("website" in patch) after.website = detailText(patch.website);
    if ("phone" in patch) after.phone = detailText(patch.phone);
    if ("city" in patch) after.city = detailText(patch.city);
    if ("state" in patch) after.state = detailText(patch.state);
    if ("priorSystem" in patch) after.priorSystem = detailText(patch.priorSystem);
    if ("seatCount" in patch) after.seatCount = patch.seatCount == null ? "" : String(patch.seatCount);
    if ("logoUrl" in patch) after.logoUrl = detailText(patch.logoUrl);
    if (patch.status) after.status = patch.status;

    for (const field of customerKeys) {
      if (field in patch && before[field] !== after[field]) {
        customerChanged.push(field);
        if (field === "seatCount") customerSet.seatCount = patch.seatCount;
        else if (field === "name") customerSet.name = after.name;
        else if (field === "status") customerSet.status = after.status;
        else customerSet[field] = after[field] || null;
      }
    }
    if (customerChanged.includes("logoUrl") && after.logoUrl) {
      customerSet.logoStorageKey = null;
      if (customer.logoStorageKey) customerChanged.push("logoStorageKey");
    }
    if (customerChanged.length > 0) {
      customerSet.pathManagedFields = nextPathManagedFields(
        customer.pathManagedFields,
        changedDetailFields(before, after, CUSTOMER_LOCK_FIELDS),
      );
      customerSet.updatedAt = new Date();
    }
  }

  const projectBefore = {
    acronym: acronymKey(project.crmAcronym || project.prismClientId || project.code),
    hubspotDealUrl: detailText(project.hubspotDealUrl),
    contractDate: toDateInput(project.contractDate),
    expectedArr: detailText(project.expectedArr).replace(/\.00$/, ""),
    capacityHandoffOn: toDateInput(project.capacityHandoffOn),
    health: project.health,
    currentPhase: detailText(project.currentPhase),
    aboutNotes: detailText(project.aboutNotes),
    description: detailText(project.description),
    prismNote: detailText(project.prismNote),
  };
  const projectAfter = { ...projectBefore };
  if (acronymPatch) projectAfter.acronym = acronymKey(patch.acronym ?? "");
  if ("hubspotDealUrl" in patch) projectAfter.hubspotDealUrl = detailText(patch.hubspotDealUrl);
  if ("contractDate" in patch) projectAfter.contractDate = patch.contractDate ?? "";
  if ("expectedArr" in patch) projectAfter.expectedArr = arr ? arr.replace(/\.00$/, "") : "";
  if ("capacityHandoffOn" in patch) projectAfter.capacityHandoffOn = patch.capacityHandoffOn ?? "";
  if (patch.health) projectAfter.health = patch.health;
  if ("currentPhase" in patch) projectAfter.currentPhase = detailText(patch.currentPhase);
  if ("aboutNotes" in patch) projectAfter.aboutNotes = detailText(patch.aboutNotes);
  if ("description" in patch) projectAfter.description = detailText(patch.description);
  if ("prismNote" in patch) projectAfter.prismNote = detailText(patch.prismNote);

  for (const field of Object.keys(projectAfter) as (keyof typeof projectAfter)[]) {
    if (projectBefore[field] !== projectAfter[field]) projectChanged.push(field);
  }
  if (acronymPatch) {
    if (acronymPatch.code && acronymPatch.code !== project.code) {
      projectSet.code = acronymPatch.code;
      projectChanged.push("code");
    }
    if (acronymPatch.crmAcronym !== project.crmAcronym) {
      projectSet.crmAcronym = acronymPatch.crmAcronym;
      projectChanged.push("crmAcronym");
    }
    if (acronymPatch.prismClientId && acronymPatch.prismClientId !== project.prismClientId) {
      projectSet.prismClientId = acronymPatch.prismClientId;
      projectChanged.push("prismClientId");
    }
  }
  if (projectChanged.includes("hubspotDealUrl")) projectSet.hubspotDealUrl = projectAfter.hubspotDealUrl || null;
  if (projectChanged.includes("contractDate")) projectSet.contractDate = contractDate;
  if (projectChanged.includes("expectedArr")) projectSet.expectedArr = arr ?? null;
  if (projectChanged.includes("capacityHandoffOn")) projectSet.capacityHandoffOn = capacityHandoffOn;
  if (projectChanged.includes("health")) projectSet.health = projectAfter.health;
  if (projectChanged.includes("currentPhase")) projectSet.currentPhase = projectAfter.currentPhase || null;
  if (projectChanged.includes("aboutNotes")) projectSet.aboutNotes = projectAfter.aboutNotes || null;
  if (projectChanged.includes("description")) projectSet.description = projectAfter.description || null;
  if (projectChanged.includes("prismNote")) projectSet.prismNote = projectAfter.prismNote || null;

  if (projectChanged.length > 0) {
    projectSet.pathManagedFields = nextPathManagedFields(
      project.pathManagedFields,
      changedDetailFields(
        {
          acronym: projectBefore.acronym,
          hubspotDealUrl: projectBefore.hubspotDealUrl,
          contractDate: projectBefore.contractDate,
          expectedArr: projectBefore.expectedArr,
          capacityHandoffOn: projectBefore.capacityHandoffOn,
        },
        {
          acronym: projectAfter.acronym,
          hubspotDealUrl: projectAfter.hubspotDealUrl,
          contractDate: projectAfter.contractDate,
          expectedArr: projectAfter.expectedArr,
          capacityHandoffOn: projectAfter.capacityHandoffOn,
        },
        PROJECT_LOCK_FIELDS,
      ),
    );
    projectSet.updatedAt = new Date();
  }

  if (customer && Object.keys(customerSet).length > 0) {
    await db.update(customerAccounts).set(customerSet).where(eq(customerAccounts.id, customer.id));
    await auditServiceWrite({
      action: "customer.updated",
      entityType: "customer_account",
      entityId: customer.id,
      route: `PATCH /api/service/sites/${project.id}`,
      changedFields: customerChanged,
      summary: `${customer.name}: service key updated site fields`,
      metadata: { projectId: project.id },
    });
  }
  if (Object.keys(projectSet).length > 0) {
    await db.update(projects).set(projectSet).where(eq(projects.id, project.id));
    await auditServiceWrite({
      action: "project.updated",
      entityType: "project",
      entityId: project.id,
      route: `PATCH /api/service/sites/${project.id}`,
      changedFields: projectChanged,
      summary: `${project.code}: service key updated site fields`,
    });
  }

  if (customerChanged.length > 0 || projectChanged.length > 0) revalidatePrismSurfaces(project.id);
  const site = await getServiceSite(project.id);
  if (!site) return { ok: false, status: 404, error: "Site not found." };
  return {
    ok: true,
    status: 200,
    body: { changedFields: [...customerChanged, ...projectChanged], site },
  };
}

function dateOrNull(
  patch: SitePatch,
  field: "contractDate" | "capacityHandoffOn",
  _current: Date | null,
): Date | null | undefined | Error {
  if (!(field in patch)) return undefined;
  const value = patch[field];
  if (!value) return null;
  const parsed = parseDateInput(value);
  if (!parsed) return new Error(`${field} must be a real date.`);
  return parsed;
}

export async function createServiceSlip(
  body: Record<string, unknown>,
): Promise<Fail | Ok<Record<string, unknown>>> {
  const unknown = unknownFields(body, SLIP_FIELDS);
  if (unknown.length > 0) return { ok: false, status: 400, error: `Unknown fields: ${unknown.join(", ")}.` };
  if (typeof body.projectId !== "string" || !isServiceId(body.projectId)) {
    return { ok: false, status: 400, error: "projectId is required." };
  }
  if (body.targetGoLiveDate !== undefined && body.targetGoLiveDate !== null) {
    if (typeof body.targetGoLiveDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.targetGoLiveDate)) {
      return { ok: false, status: 400, error: "targetGoLiveDate must be YYYY-MM-DD." };
    }
  }
  let slipDaysRaw: string | undefined;
  if (body.slipDays !== undefined && body.slipDays !== null) {
    if (typeof body.slipDays === "number" && Number.isInteger(body.slipDays)) slipDaysRaw = String(body.slipDays);
    else if (typeof body.slipDays === "string" && /^-?\d+$/.test(body.slipDays.trim())) slipDaysRaw = body.slipDays.trim();
    else return { ok: false, status: 400, error: "slipDays must be a non-zero whole number." };
  }
  if (!body.targetGoLiveDate && !slipDaysRaw) {
    return { ok: false, status: 400, error: "A slip needs targetGoLiveDate or slipDays." };
  }
  let cause: string | undefined;
  if ("cause" in body) {
    if (body.cause === null || body.cause === "") cause = "";
    else if (body.cause === "CUSTOMER" || body.cause === "PIMSY") cause = body.cause;
    else return { ok: false, status: 400, error: "cause must be CUSTOMER, PIMSY, or null." };
  }
  let note: string | undefined;
  if ("note" in body) {
    if (body.note === null) note = "";
    else if (typeof body.note !== "string") return { ok: false, status: 400, error: "note must be a string or null." };
    else if (body.note.trim().length > 4000) return { ok: false, status: 400, error: "note is too long." };
    else note = body.note;
  }
  if ("approveGoLive" in body && typeof body.approveGoLive !== "boolean") {
    return { ok: false, status: 400, error: "approveGoLive must be true or false." };
  }

  const changedFields = ["targetGoLiveDate"];
  if (slipDaysRaw) changedFields.push("slipDays");
  if ("cause" in body) changedFields.push("cause");
  if ("note" in body) changedFields.push("note");
  if (body.approveGoLive === false) changedFields.push("goLiveApplied");

  const result = await applyRequiredProjectSlip({
    actor: { kind: "service" },
    projectId: body.projectId,
    requestedGoLive: typeof body.targetGoLiveDate === "string" ? parseDateInput(body.targetGoLiveDate) : null,
    slipDaysRaw,
    slipCause: cause,
    slipNote: note,
    source: "service",
    approveGoLive: body.approveGoLive !== false,
    weekdayGoLive: true,
    preferMonday: Boolean(slipDaysRaw),
    serviceAudit: {
      route: "POST /api/service/slips",
      changedFields,
    },
  });
  if (!result.ok) {
    const status = result.error === "Project not found."
      ? 404
      : result.error === "A director has to approve this slip."
        ? 403
        : 400;
    return { ok: false, status, error: result.error };
  }
  revalidatePrismSurfaces(body.projectId);
  return {
    ok: true,
    status: 201,
    body: {
      changedFields,
      slipId: result.slipId,
      projectId: body.projectId,
      targetGoLiveDate: result.targetGoLiveDate,
      days: result.days,
      message: result.message,
    },
  };
}

export async function patchServiceSlip(
  slipId: string,
  body: Record<string, unknown>,
): Promise<Fail | Ok<Record<string, unknown>>> {
  const unknown = unknownFields(body, SLIP_PATCH_FIELDS);
  if (unknown.length > 0) return { ok: false, status: 400, error: `Unknown fields: ${unknown.join(", ")}.` };
  if (Object.keys(body).length === 0) return { ok: false, status: 400, error: "No fields to update." };

  let cause: "CUSTOMER" | "PIMSY" | null | undefined;
  if ("cause" in body) {
    if (body.cause === null) cause = null;
    else if (body.cause === "CUSTOMER" || body.cause === "PIMSY") cause = body.cause;
    else return { ok: false, status: 400, error: "cause must be CUSTOMER, PIMSY, or null." };
  }
  let note: string | null | undefined;
  if ("note" in body) {
    if (body.note === null) note = null;
    else if (typeof body.note !== "string") return { ok: false, status: 400, error: "note must be a string or null." };
    else if (body.note.trim().length > 4000) return { ok: false, status: 400, error: "note is too long." };
    else note = body.note.trim() || null;
  }

  const row = await db.query.slipEvents.findFirst({
    where: eq(slipEvents.id, slipId),
    with: { project: { columns: { id: true, code: true, archivedAt: true } } },
  });
  if (!row || row.project.archivedAt) return { ok: false, status: 404, error: "Slip not found." };

  const changedFields: string[] = [];
  const set: { cause?: "CUSTOMER" | "PIMSY" | null; note?: string | null } = {};
  if (cause !== undefined && cause !== row.cause) {
    set.cause = cause;
    changedFields.push("cause");
  }
  if (note !== undefined && note !== (row.note ?? null)) {
    set.note = note;
    changedFields.push("note");
  }
  if (changedFields.length > 0) {
    await db.update(slipEvents).set(set).where(eq(slipEvents.id, row.id));
    await auditServiceWrite({
      action: "slip.updated",
      entityType: "slip_event",
      entityId: row.id,
      route: `PATCH /api/service/slips/${row.id}`,
      changedFields,
      summary: `${row.project.code}: service key updated a slip`,
      metadata: { projectId: row.project.id },
    });
  }
  return {
    ok: true,
    status: 200,
    body: {
      id: row.id,
      projectId: row.project.id,
      changedFields,
      cause: set.cause === undefined ? row.cause : set.cause,
      note: set.note === undefined ? row.note : set.note,
    },
  };
}

function commentVisibility(value: unknown): "INTERNAL" | "SHARED" | Fail {
  if (value === undefined) return "INTERNAL";
  if (value === "INTERNAL" || value === "SHARED") return value;
  return { ok: false, status: 400, error: "visibility must be INTERNAL or SHARED." };
}

export async function createServiceComment(
  body: Record<string, unknown>,
): Promise<Fail | Ok<Record<string, unknown>>> {
  const unknown = unknownFields(body, COMMENT_FIELDS);
  if (unknown.length > 0) return { ok: false, status: 400, error: `Unknown fields: ${unknown.join(", ")}.` };
  if (typeof body.taskId !== "string" || !isServiceId(body.taskId)) {
    return { ok: false, status: 400, error: "taskId is required." };
  }
  if (typeof body.body !== "string" || !body.body.trim()) {
    return { ok: false, status: 400, error: "Write a comment first." };
  }
  if (body.body.trim().length > 10000) return { ok: false, status: 400, error: "That comment is too long." };
  const visibility = commentVisibility(body.visibility);
  if (typeof visibility !== "string") return visibility;

  const task = await db.query.tasks.findFirst({
    where: eq(tasks.id, body.taskId),
    columns: { id: true, title: true, projectId: true, visibility: true },
    with: { project: { columns: { id: true, archivedAt: true } } },
  });
  if (!task || task.project.archivedAt) return { ok: false, status: 404, error: "Task not found." };
  const storedVisibility = task.visibility === "INTERNAL" ? "INTERNAL" : visibility;
  const text = body.body.trim();

  const [created] = await db
    .insert(taskComments)
    .values({
      taskId: task.id,
      authorId: null,
      serviceActor: SERVICE_ACTOR,
      body: text,
      visibility: storedVisibility,
    })
    .returning({ id: taskComments.id, createdAt: taskComments.createdAt });

  const changedFields = ["body", "visibility"];
  await auditServiceWrite({
    action: "task.commented",
    entityType: "task_comment",
    entityId: created.id,
    route: "POST /api/service/comments",
    changedFields,
    summary: task.title,
    metadata: { projectId: task.projectId, taskId: task.id, visibility: storedVisibility },
  });

  return {
    ok: true,
    status: 201,
    body: {
      id: created.id,
      taskId: task.id,
      projectId: task.projectId,
      body: text,
      visibility: storedVisibility,
      serviceActor: SERVICE_ACTOR,
      author: null,
      changedFields,
      createdAt: created.createdAt.toISOString(),
    },
  };
}

export async function patchServiceComment(
  commentId: string,
  body: Record<string, unknown>,
): Promise<Fail | Ok<Record<string, unknown>>> {
  const unknown = unknownFields(body, COMMENT_PATCH_FIELDS);
  if (unknown.length > 0) return { ok: false, status: 400, error: `Unknown fields: ${unknown.join(", ")}.` };
  if (Object.keys(body).length === 0) return { ok: false, status: 400, error: "No fields to update." };

  let text: string | undefined;
  if ("body" in body) {
    if (typeof body.body !== "string" || !body.body.trim()) {
      return { ok: false, status: 400, error: "Write a comment first." };
    }
    if (body.body.trim().length > 10000) return { ok: false, status: 400, error: "That comment is too long." };
    text = body.body.trim();
  }
  const visibility = "visibility" in body ? commentVisibility(body.visibility) : undefined;
  if (visibility && typeof visibility !== "string") return visibility;

  const comment = await db.query.taskComments.findFirst({
    where: eq(taskComments.id, commentId),
    with: {
      task: {
        columns: { id: true, title: true, projectId: true, visibility: true },
        with: { project: { columns: { archivedAt: true } } },
      },
    },
  });
  if (!comment || comment.deletedAt || comment.task.project.archivedAt) {
    return { ok: false, status: 404, error: "Comment not found." };
  }
  if (comment.serviceActor !== SERVICE_ACTOR) {
    return { ok: false, status: 403, error: "Service key cannot change another person's comment." };
  }
  if (visibility === "SHARED" && comment.task.visibility === "INTERNAL") {
    return { ok: false, status: 400, error: "That task is internal, so the comment stays internal." };
  }

  const changedFields: string[] = [];
  const set: { body?: string; visibility?: "INTERNAL" | "SHARED"; editedAt?: Date } = {};
  if (text !== undefined && text !== comment.body) {
    set.body = text;
    set.editedAt = new Date();
    changedFields.push("body");
  }
  if (visibility && visibility !== comment.visibility) {
    set.visibility = visibility;
    set.editedAt = new Date();
    changedFields.push("visibility");
  }
  if (changedFields.length > 0) {
    await db.update(taskComments).set(set).where(eq(taskComments.id, comment.id));
    await auditServiceWrite({
      action: "task.comment.edited",
      entityType: "task_comment",
      entityId: comment.id,
      route: `PATCH /api/service/comments/${comment.id}`,
      changedFields,
      summary: comment.task.title,
      metadata: { projectId: comment.task.projectId, taskId: comment.task.id },
    });
  }
  return {
    ok: true,
    status: 200,
    body: {
      id: comment.id,
      taskId: comment.task.id,
      projectId: comment.task.projectId,
      body: set.body ?? comment.body,
      visibility: set.visibility ?? comment.visibility,
      serviceActor: SERVICE_ACTOR,
      changedFields,
    },
  };
}
