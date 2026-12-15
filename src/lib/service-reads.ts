/**
 * Read models for the service API. Same roster and analysis the staff pages use.
 * No passwords, webhook URLs, storage keys, or internal notes.
 */

import { and, asc, desc, eq, isNull, ne } from "drizzle-orm";

import { db } from "@/db";
import { projects, slipEvents, taskComments, tasks } from "@/db/schema";
import { sumSlipDays } from "@/lib/engagement-roster";
import { toDateInput } from "@/lib/dates";
import { inferPrismStatus } from "@/lib/prism-status";
import {
  forecastAccuracy,
  listCompletedForAnalysis,
  onTimeByComplexityTier,
  onTimeByEra,
  onTimeByOwner,
  slipAttribution,
} from "@/lib/queries";
function day(value: Date | string | null | undefined): string | null {
  const text = toDateInput(value);
  return text || null;
}

function iso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

type RosterSource = {
  id: string;
  name: string;
  code: string;
  status: string;
  currentPhase: string | null;
  capacityHandoffOn: Date | null;
  health: string;
  leadId: string | null;
  coLeadId: string | null;
  thirdSpecialistId: string | null;
  ownerSplitPercent: number;
  leadSplitPercent: number;
  coLeadSplitPercent: number;
  thirdSplitPercent: number;
  customHoursPerWeek: number | null;
  prismStatus: string | null;
  prismNote: string | null;
  prismClientId: string | null;
  crmAcronym: string | null;
  startDate: Date | null;
  initialGoLiveDate: Date | null;
  targetGoLiveDate: Date | null;
  actualGoLiveDate: Date | null;
  estimatedHours: number | null;
  contractDate: Date | null;
  expectedArr: string | null;
  description: string | null;
  aboutNotes: string | null;
  hubspotDealUrl: string | null;
  excludeFromAnalytics: boolean;
  customerAccount: {
    id: string;
    name: string;
    status: string;
    practiceType: string | null;
    website: string | null;
    phone: string | null;
    city: string | null;
    state: string | null;
    priorSystem: string | null;
    seatCount: number | null;
    logoUrl: string | null;
    logoStorageKey: string | null;
    excludeFromAnalytics: boolean;
  } | null;
  lead: { id: string; name: string | null; email: string | null } | null;
  coLead: { id: string; name: string | null; email: string | null } | null;
  thirdSpecialist: { id: string; name: string | null; email: string | null } | null;
  scope: {
    userCount: number;
    locationCount: number;
    trainingsPerWeek: number;
    complexityTier: string;
    estimatedHours: number | null;
    serviceLines: string[];
  } | null;
  slipEvents: { days: number | null; goLiveApplied: boolean | null }[];
};

function personName(person: { name: string | null; email: string | null } | null): string | null {
  return person?.name ?? person?.email ?? null;
}

function rosterRow(row: RosterSource) {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    acronym: row.crmAcronym || row.prismClientId || row.code,
    status: row.status,
    health: row.health,
    currentPhase: row.currentPhase,
    prismStatus: row.prismStatus,
    prismNote: row.prismNote,
    effectivePrismStatus: inferPrismStatus({
      prismStatus: row.prismStatus,
      projectStatus: row.status,
      customerStatus: row.customerAccount?.status,
      startDate: row.startDate,
    }),
    customerId: row.customerAccount?.id ?? null,
    customerName: row.customerAccount?.name ?? null,
    customerStatus: row.customerAccount?.status ?? null,
    leadId: row.leadId,
    leadName: personName(row.lead),
    coLeadId: row.coLeadId,
    coLeadName: personName(row.coLead),
    thirdSpecialistId: row.thirdSpecialistId,
    thirdSpecialistName: personName(row.thirdSpecialist),
    ownerSplitPercent: row.ownerSplitPercent,
    leadSplitPercent: row.leadSplitPercent,
    coLeadSplitPercent: row.coLeadSplitPercent,
    thirdSplitPercent: row.thirdSplitPercent,
    customHoursPerWeek: row.customHoursPerWeek,
    userCount: row.scope?.userCount ?? null,
    locationCount: row.scope?.locationCount ?? null,
    trainingsPerWeek: row.scope?.trainingsPerWeek ?? null,
    complexityTier: row.scope?.complexityTier ?? null,
    serviceLines: row.scope?.serviceLines ?? [],
    estimatedHours: row.estimatedHours,
    scopeEstimatedHours: row.scope?.estimatedHours ?? null,
    displayHours: row.customHoursPerWeek ?? row.scope?.estimatedHours ?? row.estimatedHours,
    startDate: day(row.startDate),
    initialGoLiveDate: day(row.initialGoLiveDate),
    targetGoLiveDate: day(row.targetGoLiveDate),
    actualGoLiveDate: day(row.actualGoLiveDate),
    capacityHandoffOn: day(row.capacityHandoffOn),
    contractDate: day(row.contractDate),
    expectedArr: row.expectedArr,
    slipDays: sumSlipDays(row.slipEvents),
    excludeFromAnalytics:
      row.excludeFromAnalytics || row.customerAccount?.excludeFromAnalytics === true,
  };
}

const rosterWith = {
  customerAccount: {
    columns: {
      id: true,
      name: true,
      status: true,
      practiceType: true,
      website: true,
      phone: true,
      city: true,
      state: true,
      priorSystem: true,
      seatCount: true,
      logoUrl: true,
      logoStorageKey: true,
      excludeFromAnalytics: true,
    },
  },
  scope: true,
  lead: { columns: { id: true, name: true, email: true } },
  coLead: { columns: { id: true, name: true, email: true } },
  thirdSpecialist: { columns: { id: true, name: true, email: true } },
  slipEvents: { columns: { days: true, goLiveApplied: true } },
} as const;

export async function listServiceRoster() {
  const rows = await db.query.projects.findMany({
    where: and(
      isNull(projects.archivedAt),
      eq(projects.type, "IMPLEMENTATION"),
      ne(projects.status, "CANCELLED"),
    ),
    with: rosterWith,
    orderBy: [asc(projects.code)],
  });
  return rows.map((row) => rosterRow(row));
}

export async function getServiceSite(projectId: string) {
  const row = await db.query.projects.findFirst({
    where: and(eq(projects.id, projectId), isNull(projects.archivedAt)),
    with: rosterWith,
  });
  if (!row) return null;
  const recentSlips = await db.query.slipEvents.findMany({
    where: eq(slipEvents.projectId, projectId),
    columns: {
      id: true,
      days: true,
      goLiveApplied: true,
      fromDate: true,
      toDate: true,
      cause: true,
      note: true,
      createdAt: true,
    },
    orderBy: [desc(slipEvents.createdAt)],
    limit: 50,
  });
  const base = rosterRow(row);
  return {
    ...base,
    description: row.description,
    aboutNotes: row.aboutNotes,
    hubspotDealUrl: row.hubspotDealUrl,
    customer: row.customerAccount
      ? {
          id: row.customerAccount.id,
          name: row.customerAccount.name,
          status: row.customerAccount.status,
          practiceType: row.customerAccount.practiceType,
          website: row.customerAccount.website,
          phone: row.customerAccount.phone,
          city: row.customerAccount.city,
          state: row.customerAccount.state,
          priorSystem: row.customerAccount.priorSystem,
          seatCount: row.customerAccount.seatCount,
          logoUrl: row.customerAccount.logoUrl,
          hasUploadedLogo: Boolean(row.customerAccount.logoStorageKey),
        }
      : null,
    slips: recentSlips.map((slip) => ({
      id: slip.id,
      fromDate: day(slip.fromDate),
      toDate: day(slip.toDate),
      days: slip.days,
      cause: slip.cause,
      note: slip.note,
      goLiveApplied: slip.goLiveApplied,
      createdAt: iso(slip.createdAt),
    })),
  };
}

export async function serviceAnalytics() {
  const [completed, forecast, owners, tiers, eras, slips] = await Promise.all([
    listCompletedForAnalysis(),
    forecastAccuracy(),
    onTimeByOwner(),
    onTimeByComplexityTier(),
    onTimeByEra(),
    slipAttribution(),
  ]);
  return {
    completed: completed.map((row) => ({
      ...row,
      startDate: day(row.startDate),
      initialGoLiveDate: day(row.initialGoLiveDate),
      actualGoLiveDate: day(row.actualGoLiveDate),
    })),
    forecast,
    onTimeByOwner: owners,
    onTimeByComplexityTier: tiers,
    onTimeByEra: eras,
    slipAttribution: slips,
  };
}

export async function listServiceSlips(projectId?: string) {
  if (projectId) {
    const project = await db.query.projects.findFirst({
      where: eq(projects.id, projectId),
      columns: { id: true, archivedAt: true },
    });
    if (!project || project.archivedAt) return null;
  }
  const rows = await db
    .select({
      id: slipEvents.id,
      projectId: slipEvents.projectId,
      code: projects.code,
      crmAcronym: projects.crmAcronym,
      excludeFromAnalytics: projects.excludeFromAnalytics,
      fromDate: slipEvents.fromDate,
      toDate: slipEvents.toDate,
      days: slipEvents.days,
      cause: slipEvents.cause,
      note: slipEvents.note,
      goLiveApplied: slipEvents.goLiveApplied,
      createdById: slipEvents.createdById,
      createdAt: slipEvents.createdAt,
    })
    .from(slipEvents)
    .innerJoin(projects, eq(projects.id, slipEvents.projectId))
    .where(and(isNull(projects.archivedAt), projectId ? eq(slipEvents.projectId, projectId) : undefined))
    .orderBy(desc(slipEvents.createdAt))
    .limit(500);
  return rows.map((row) => ({
    id: row.id,
    projectId: row.projectId,
    code: row.crmAcronym || row.code,
    fromDate: day(row.fromDate),
    toDate: day(row.toDate),
    days: row.days,
    cause: row.cause,
    note: row.note,
    goLiveApplied: row.goLiveApplied,
    createdById: row.createdById,
    createdAt: iso(row.createdAt),
    excludeFromAnalytics: row.excludeFromAnalytics,
  }));
}

export async function listServiceComments(taskId: string) {
  const task = await db.query.tasks.findFirst({
    where: eq(tasks.id, taskId),
    columns: { id: true, title: true, projectId: true, visibility: true },
    with: { project: { columns: { id: true, archivedAt: true, code: true } } },
  });
  if (!task || task.project.archivedAt) return null;
  const rows = await db.query.taskComments.findMany({
    where: and(eq(taskComments.taskId, taskId), isNull(taskComments.deletedAt)),
    orderBy: [asc(taskComments.createdAt)],
    limit: 200,
    with: { author: { columns: { id: true, name: true } } },
  });
  return {
    task: {
      id: task.id,
      title: task.title,
      projectId: task.projectId,
      projectCode: task.project.code,
      visibility: task.visibility,
    },
    comments: rows.map((row) => ({
      id: row.id,
      taskId: row.taskId,
      body: row.body,
      visibility: row.visibility,
      serviceActor: row.serviceActor,
      author: row.author ? { id: row.author.id, name: row.author.name } : null,
      createdAt: iso(row.createdAt),
      editedAt: iso(row.editedAt),
    })),
  };
}
