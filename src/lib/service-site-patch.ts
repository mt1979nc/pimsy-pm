/**
 * Allowlist and validation for PATCH /api/service/sites/:id.
 * Pure: no database. Unknown fields are rejected so the service key cannot
 * set roles, archive a site, or write anything outside this list.
 */

import { customerDetailError } from "@/lib/detail-locks";
import { parseDateInput, toDateInput } from "@/lib/dates";

export const SITE_PATCH_FIELDS = [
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
  "acronym",
  "hubspotDealUrl",
  "contractDate",
  "expectedArr",
  "capacityHandoffOn",
  "health",
  "currentPhase",
  "aboutNotes",
  "description",
  "prismNote",
] as const;

export type SitePatchField = (typeof SITE_PATCH_FIELDS)[number];

const CUSTOMER_STATUSES = ["PROSPECT", "ONBOARDING", "LIVE", "AT_RISK", "CHURNED"] as const;
const HEALTH = ["GREEN", "YELLOW", "RED"] as const;

export type SitePatch = {
  name?: string;
  practiceType?: string | null;
  website?: string | null;
  phone?: string | null;
  city?: string | null;
  state?: string | null;
  priorSystem?: string | null;
  seatCount?: number | null;
  logoUrl?: string | null;
  status?: (typeof CUSTOMER_STATUSES)[number];
  acronym?: string;
  hubspotDealUrl?: string | null;
  contractDate?: string | null;
  expectedArr?: string | null;
  capacityHandoffOn?: string | null;
  health?: (typeof HEALTH)[number];
  currentPhase?: string | null;
  aboutNotes?: string | null;
  description?: string | null;
  prismNote?: string | null;
};

const NOTE_FIELDS = ["aboutNotes", "description", "prismNote"] as const;
const SHORT_TEXT: Partial<Record<SitePatchField, number>> = {
  practiceType: 120,
  phone: 80,
  city: 120,
  state: 80,
  priorSystem: 200,
  website: 2000,
  logoUrl: 2000,
  hubspotDealUrl: 2000,
};

export function parseSitePatch(
  body: Record<string, unknown>,
): { ok: true; patch: SitePatch } | { ok: false; error: string } {
  const unknown = Object.keys(body)
    .filter((key) => !SITE_PATCH_FIELDS.includes(key as SitePatchField))
    .sort();
  if (unknown.length > 0) return { ok: false, error: `Unknown fields: ${unknown.join(", ")}.` };
  if (Object.keys(body).length === 0) return { ok: false, error: "No fields to update." };

  const patch: SitePatch = {};

  if ("name" in body) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      return { ok: false, error: "Customer name is required." };
    }
    if (body.name.trim().length > 200) return { ok: false, error: "Customer name is too long." };
    patch.name = body.name.trim();
  }

  if ("acronym" in body) {
    if (typeof body.acronym !== "string") return { ok: false, error: "Acronym must be a string." };
    patch.acronym = body.acronym.trim();
  }

  if ("status" in body) {
    if (typeof body.status !== "string" || !CUSTOMER_STATUSES.includes(body.status as (typeof CUSTOMER_STATUSES)[number])) {
      return { ok: false, error: "Choose a customer status." };
    }
    patch.status = body.status as SitePatch["status"];
  }

  if ("health" in body) {
    if (typeof body.health !== "string" || !HEALTH.includes(body.health as (typeof HEALTH)[number])) {
      return { ok: false, error: "Health must be GREEN, YELLOW, or RED." };
    }
    patch.health = body.health as SitePatch["health"];
  }

  if ("seatCount" in body) {
    if (body.seatCount === null) patch.seatCount = null;
    else if (typeof body.seatCount !== "number" || !Number.isInteger(body.seatCount) || body.seatCount < 0) {
      return { ok: false, error: "Seats must be a whole number or null." };
    } else patch.seatCount = body.seatCount;
  }

  if ("expectedArr" in body) {
    if (body.expectedArr === null) patch.expectedArr = null;
    else if (typeof body.expectedArr === "number" && Number.isFinite(body.expectedArr)) {
      patch.expectedArr = String(body.expectedArr);
    } else if (typeof body.expectedArr === "string") patch.expectedArr = body.expectedArr.trim();
    else return { ok: false, error: "Expected ARR is a dollar amount, like 32400." };
  }

  for (const field of ["contractDate", "capacityHandoffOn"] as const) {
    if (!(field in body)) continue;
    const value = body[field];
    if (value === null) {
      patch[field] = null;
      continue;
    }
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
      return { ok: false, error: `${field} must be YYYY-MM-DD or null.` };
    }
    const text = value.trim();
    const parsed = parseDateInput(text);
    if (!parsed || toDateInput(parsed) !== text) {
      return { ok: false, error: `${field} must be a real date.` };
    }
    patch[field] = text;
  }

  for (const field of NOTE_FIELDS) {
    if (!(field in body)) continue;
    const text = nullableText(body[field], field, 20000);
    if (typeof text !== "string" && text !== null) return text;
    patch[field] = text;
  }

  for (const field of ["currentPhase"] as const) {
    if (!(field in body)) continue;
    const text = nullableText(body[field], field, 64);
    if (typeof text !== "string" && text !== null) return text;
    patch[field] = text;
  }

  for (const field of Object.keys(SHORT_TEXT) as SitePatchField[]) {
    if (!(field in body) || field in patch) continue;
    const text = nullableText(body[field], field, SHORT_TEXT[field] ?? 2000);
    if (typeof text !== "string" && text !== null) return text;
    (patch as Record<string, string | null>)[field] = text;
  }

  const detailError = customerDetailError({
    name: patch.name ?? "Site",
    acronym: patch.acronym ?? "AB",
    website: patch.website ?? "",
    logoUrl: patch.logoUrl ?? "",
    hubspotDealUrl: patch.hubspotDealUrl ?? "",
    seatCount: patch.seatCount == null ? "" : String(patch.seatCount),
    status: patch.status ?? "",
    contractDate: patch.contractDate ?? "",
    expectedArr: patch.expectedArr ?? "",
  });
  if (detailError) return { ok: false, error: detailError };

  return { ok: true, patch };
}

function nullableText(
  value: unknown,
  field: string,
  max: number,
): string | null | { ok: false; error: string } {
  if (value === null) return null;
  if (typeof value !== "string") return { ok: false, error: `${field} must be a string or null.` };
  const trimmed = value.trim();
  if (trimmed.length > max) return { ok: false, error: `${field} is too long.` };
  return trimmed.length === 0 ? null : trimmed;
}
