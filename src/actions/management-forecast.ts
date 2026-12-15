"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, asc, eq, ne } from "drizzle-orm";

import { db } from "@/db";
import { projects } from "@/db/schema";
import { requirePortfolioAccess } from "@/lib/guard";
import { canManagePrismCapacity, ForbiddenError } from "@/lib/authz";
import { audit } from "@/lib/audit";
import { loadCapacityForecast, loadForecastExclusions, saveForecastExclusions } from "@/lib/forecast-data";
import { normalizeForecastCode, parseExclusionCodes } from "@/lib/forecast";
import { ensureForecastEngagement } from "@/lib/forecast-client-db";
import { scopeEstimateFromForm } from "@/actions/management-engagements";
import { includedInAnalytics } from "@/lib/analytics-scope";
import { revalidatePrismSurfaces } from "@/lib/prism-surfaces";
import type { ActionState } from "@/actions/messages";

export async function getManagementForecast(weeksAhead = 12) {
  await requirePortfolioAccess();
  const [forecast, exclusions, knownCodes] = await Promise.all([
    loadCapacityForecast(weeksAhead),
    loadForecastExclusions(),
    listImplementationCodes(),
  ]);
  return { forecast, exclusions, knownCodes };
}

export async function listImplementationCodes(): Promise<string[]> {
  const rows = await db.query.projects.findMany({
    // Include archived completed implementations (Prism history sets archivedAt)
    // so SENSORI-style outliers appear on the exclusions checklist.
    where: and(
      eq(projects.type, "IMPLEMENTATION"),
      ne(projects.status, "CANCELLED"),
      includedInAnalytics(),
    ),
    columns: { code: true, crmAcronym: true, prismClientId: true },
    orderBy: [asc(projects.code)],
  });
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of rows) {
    const code = normalizeForecastCode(r.crmAcronym || r.prismClientId || r.code);
    if (!code || seen.has(code)) continue;
    seen.add(code);
    out.push(code);
  }
  return out;
}

export async function updateForecastExclusions(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requirePortfolioAccess();
  if (!canManagePrismCapacity(actor)) {
    throw new ForbiddenError("Prism access required.");
  }

  const raw = formData.get("exclusions")?.toString() ?? "";
  const fromText = raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const fromBoxes = formData.getAll("exclusionCode").map((v) => String(v));
  const merged = parseExclusionCodes([...fromBoxes, ...fromText]);

  const saved = await saveForecastExclusions(merged);

  await audit({
    actor,
    action: "management.forecast.exclusions",
    entityType: "org_settings",
    entityId: "singleton",
    summary: `Forecast Analysis exclusions: ${saved.join(", ") || "(none)"}`,
    metadata: { exclusions: saved },
  });

  revalidatePath("/management");
  revalidatePath("/management/forecast");
  revalidatePath("/management/analysis");
  revalidatePath("/management/capacity");
  return { ok: true };
}

/** Acronym and customer name. Pipeline, so it shows on the Roster Active tab and stays off weekly hours. */
export async function addForecastClient(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePortfolioAccess();
  if (!canManagePrismCapacity(actor)) {
    throw new ForbiddenError("Prism access required.");
  }

  const withScope = formData.get("estimateScope")?.toString() === "1";
  const estimate = withScope ? await scopeEstimateFromForm(formData) : null;
  const saved = await ensureForecastEngagement({
    acronym: formData.get("acronym")?.toString() ?? "",
    accountName: formData.get("accountName")?.toString() ?? "",
    prismStatus: "pipeline",
    actor,
    auditMetadata: { source: withScope ? "new-sites" : "forecast-page" },
    ...(estimate
      ? {
          kickoffDate: estimate.kickoffDate,
          initialGoLiveDate: estimate.targetGoLiveDate,
          targetGoLiveDate: estimate.targetGoLiveDate,
          estimatedHours: Math.round(estimate.estimatedHours),
          scope: estimate.scope,
        }
      : {}),
  });
  if (!saved.ok) return { error: saved.error };

  revalidatePrismSurfaces(saved.id);
  const stayOnNewSites = formData.get("returnTo")?.toString() === "/new-sites";
  if (saved.created && stayOnNewSites) redirect("/new-sites");
  if (saved.created) redirect(`/management/engagements?q=${encodeURIComponent(saved.acronym)}`);
  redirect(`/management/engagements/${saved.id}`);
}
