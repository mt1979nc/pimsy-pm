/**
 * Persist a Forecast client as the implementation engagement the Roster lists.
 * Server-only.
 */

import { eq, or } from "drizzle-orm";

import type { Actor } from "@/lib/authz";
import { audit } from "@/lib/audit";
import { db } from "@/db";
import { customerAccounts, projectMembers, projectScopes, projects } from "@/db/schema";
import type { ComplexityTier, DiscoveryScenario } from "@/db/schema";
import { DEFAULT_SCOPE, complexityTier } from "@/lib/estimator";
import {
  FORECAST_ROSTER_DESCRIPTION,
  findForecastEngagementMatch,
  forecastCustomerSlug,
  planForecastClient,
  type ForecastClientPlan,
  type ForecastEngagementMatch,
} from "@/lib/forecast-client";

export type ForecastEngagementScope = {
  userCount: number;
  locationCount: number;
  formPageCount: number;
  trainingsPerWeek: number;
  serviceLines: string[];
  stateCompliance: boolean;
  minimalOrgStructure: boolean;
  intakeAssistant: boolean;
  complexityTier: ComplexityTier;
  estimatedHours: number;
  discoveryScenario: DiscoveryScenario;
  skipUsFederalHolidays: boolean;
};

export type EnsureForecastEngagementInput = {
  acronym: string;
  accountName: string;
  prismStatus?: string | null;
  leadId?: string | null;
  coLeadId?: string | null;
  thirdSpecialistId?: string | null;
  ownerSplitPercent?: number;
  leadSplitPercent?: number;
  coLeadSplitPercent?: number;
  thirdSplitPercent?: number;
  customHoursPerWeek?: number | null;
  prismNote?: string | null;
  kickoffDate?: Date | null;
  initialGoLiveDate?: Date | null;
  targetGoLiveDate?: Date | null;
  estimatedHours?: number | null;
  hubspotDealUrl?: string | null;
  excludeFromAnalytics?: boolean;
  scope?: ForecastEngagementScope | null;
  actor?: Actor | null;
  auditMetadata?: Record<string, unknown>;
};

export type EnsureForecastEngagementResult =
  | { ok: true; id: string; created: boolean; acronym: string }
  | { ok: false; error: string };

function defaultScope(): ForecastEngagementScope {
  const scope = DEFAULT_SCOPE;
  return {
    ...scope,
    complexityTier: complexityTier(scope),
    estimatedHours: 0,
    discoveryScenario: "TYPICAL",
    skipUsFederalHolidays: true,
  };
}

async function loadAcronymMatches(acronym: string): Promise<ForecastEngagementMatch[]> {
  const rows = await db.query.projects.findMany({
    where: or(eq(projects.code, acronym), eq(projects.prismClientId, acronym), eq(projects.crmAcronym, acronym)),
    columns: {
      id: true,
      code: true,
      prismClientId: true,
      crmAcronym: true,
      archivedAt: true,
      type: true,
      status: true,
      currentPhase: true,
      capacityHandoffOn: true,
      prismStatus: true,
      startDate: true,
    },
    with: { customerAccount: { columns: { status: true } } },
  });
  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    prismClientId: row.prismClientId,
    crmAcronym: row.crmAcronym,
    archivedAt: row.archivedAt,
    type: row.type,
    status: row.status,
    customerStatus: row.customerAccount?.status ?? null,
    currentPhase: row.currentPhase,
    capacityHandoffOn: row.capacityHandoffOn,
    prismStatus: row.prismStatus,
    startDate: row.startDate,
  }));
}

type ForecastWriter = Pick<typeof db, "query" | "insert" | "update">;

/** Reuse the account when the name matches, including a live or analytics-excluded one. */
async function customerForForecastClient(
  writer: ForecastWriter,
  plan: ForecastClientPlan,
  seatCount: number | null,
): Promise<string> {
  const base = forecastCustomerSlug(plan.accountName);
  for (let i = 0; i < 50; i++) {
    const slug = (i === 0 ? base : `${base}-${i + 1}`).slice(0, 60);
    const existing = await writer.query.customerAccounts.findFirst({
      where: eq(customerAccounts.slug, slug),
      columns: { id: true, status: true, excludeFromAnalytics: true, archivedAt: true },
    });
    if (!existing) {
      const [row] = await writer
        .insert(customerAccounts)
        .values({
          name: plan.accountName,
          slug,
          seatCount,
          status: plan.customerStatus,
          excludeFromAnalytics: false,
        })
        .returning({ id: customerAccounts.id });
      return row.id;
    }
    if (!existing.archivedAt) {
      await writer
        .update(customerAccounts)
        .set({ seatCount, updatedAt: new Date() })
        .where(eq(customerAccounts.id, existing.id));
      return existing.id;
    }
  }
  throw new Error("Could not assign a customer for this client.");
}

/**
 * Create the engagement, or return the one already on the Active roster.
 * Does not insert a second row for the same acronym. Does not unarchive.
 */
export async function ensureForecastEngagement(
  input: EnsureForecastEngagementInput,
): Promise<EnsureForecastEngagementResult> {
  const plan = planForecastClient(input);
  if ("error" in plan) return { ok: false, error: plan.error };

  const match = findForecastEngagementMatch(plan.acronym, await loadAcronymMatches(plan.acronym));
  if (match.kind === "blocked") return { ok: false, error: match.error };
  if (match.kind === "reuse") return { ok: true, id: match.id, created: false, acronym: plan.acronym };

  const scope = input.scope ?? defaultScope();
  const seatCount = scope.userCount;
  const leadId = input.leadId ?? null;
  const coLeadId = input.coLeadId ?? null;
  const thirdSpecialistId = input.thirdSpecialistId ?? null;

  let projectId: string;
  try {
    projectId = await db.transaction(async (tx) => {
    const customerId = await customerForForecastClient(tx, plan, seatCount);
    const [project] = await tx
      .insert(projects)
      .values({
        name: `${plan.accountName} — PIMSY implementation`,
        code: plan.acronym,
        type: "IMPLEMENTATION",
        status: plan.projectStatus,
        customerAccountId: customerId,
        leadId,
        coLeadId,
        thirdSpecialistId,
        ownerSplitPercent: input.ownerSplitPercent ?? (leadId ? 100 : 0),
        leadSplitPercent: input.leadSplitPercent ?? (leadId ? 100 : 0),
        coLeadSplitPercent: input.coLeadSplitPercent ?? 0,
        thirdSplitPercent: input.thirdSplitPercent ?? 0,
        customHoursPerWeek: input.customHoursPerWeek ?? null,
        prismStatus: plan.prismStatus,
        prismNote: input.prismNote ?? null,
        startDate: input.kickoffDate ?? null,
        initialGoLiveDate: input.initialGoLiveDate ?? null,
        targetGoLiveDate: input.targetGoLiveDate ?? null,
        estimatedHours: input.estimatedHours ?? null,
        portalEnabled: plan.prismStatus !== "pipeline",
        prismClientId: plan.acronym,
        crmAcronym: plan.acronym,
        hubspotDealUrl: input.hubspotDealUrl ?? null,
        excludeFromAnalytics: input.excludeFromAnalytics ?? false,
        description: FORECAST_ROSTER_DESCRIPTION,
      })
      .returning({ id: projects.id });

    if (leadId) {
      await tx
        .insert(projectMembers)
        .values({ projectId: project.id, userId: leadId, role: "LEAD" })
        .onConflictDoNothing();
    }
    for (const userId of [coLeadId, thirdSpecialistId]) {
      if (userId && userId !== leadId) {
        await tx
          .insert(projectMembers)
          .values({ projectId: project.id, userId, role: "CONTRIBUTOR" })
          .onConflictDoNothing();
      }
    }

    await tx.insert(projectScopes).values({
      projectId: project.id,
      userCount: scope.userCount,
      locationCount: scope.locationCount,
      formPageCount: scope.formPageCount,
      trainingsPerWeek: scope.trainingsPerWeek,
      serviceLines: scope.serviceLines,
      stateCompliance: scope.stateCompliance,
      minimalOrgStructure: scope.minimalOrgStructure,
      intakeAssistant: scope.intakeAssistant,
      complexityTier: scope.complexityTier,
      estimatedHours: scope.estimatedHours,
      discoveryScenario: scope.discoveryScenario,
      skipUsFederalHolidays: scope.skipUsFederalHolidays,
    });

    return project.id;
    });
  } catch (err) {
    const again = findForecastEngagementMatch(plan.acronym, await loadAcronymMatches(plan.acronym));
    if (again.kind === "reuse") return { ok: true, id: again.id, created: false, acronym: plan.acronym };
    throw err;
  }

  await audit({
    actor: input.actor ?? null,
    action: "management.engagement.created",
    entityType: "project",
    entityId: projectId,
    summary: `${plan.acronym}: added to roster (${plan.prismStatus})`,
    metadata: { prismStatus: plan.prismStatus, source: "forecast", ...input.auditMetadata },
  });

  return { ok: true, id: projectId, created: true, acronym: plan.acronym };
}
