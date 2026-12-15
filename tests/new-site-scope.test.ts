import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { DEFAULT_SCOPE, SERVICE_LINE_LABELS, estimateHours } from "@/lib/estimator";

describe("New sites scope", () => {
  it("uses every Forecast+ service line, including Eating Disorder and Court Ordered", () => {
    expect(SERVICE_LINE_LABELS.EATING_DISORDER).toBe("Eating Disorder");
    expect(SERVICE_LINE_LABELS.COURT_ORDERED_SERVICES).toBe("Court Ordered Services");
    const fields = readFileSync(resolve(process.cwd(), "src/components/forecast-scope-fields.tsx"), "utf8");
    expect(fields).toMatch(/name="userCount"/);
    expect(fields).toMatch(/name="locationCount"/);
    expect(fields).toMatch(/name="formPageCount"/);
    expect(fields).toMatch(/name="trainingsPerWeek"/);
    expect(fields).toMatch(/name="serviceLines"/);
    expect(fields).toMatch(/name="stateCompliance"/);
    expect(fields).toMatch(/name="minimalOrgStructure"/);
    expect(fields).toMatch(/name="intakeAssistant"/);
    expect(fields).toMatch(/Intake Assistant/);
    const form = readFileSync(resolve(process.cwd(), "src/app/(app)/new-sites/new-site-form.tsx"), "utf8");
    expect(form).toMatch(/recommendGoLive/);
    expect(form).toMatch(/estimateScope/);
    expect(form).toMatch(/ForecastScopeFields/);
    expect(form).toMatch(/Billing setup is included/);
    const save = readFileSync(resolve(process.cwd(), "src/actions/management-forecast.ts"), "utf8");
    expect(save).toMatch(/scopeEstimateFromForm/);
    expect(save).toMatch(/prismStatus: "pipeline"/);
  });

  it("adds Eating Disorder hours on top of billing setup, using the Forecast+ weights", () => {
    const base = estimateHours(DEFAULT_SCOPE);
    expect(base.lineItems.some((line) => line.label === "Billing config" && line.hours === 3)).toBe(true);
    const withDisorder = estimateHours({
      ...DEFAULT_SCOPE,
      serviceLines: [...DEFAULT_SCOPE.serviceLines, "EATING_DISORDER"],
    });
    expect(withDisorder.totalHours).toBeCloseTo(base.totalHours + 2, 5);
    expect(withDisorder.lineItems.some((line) => line.label === "Eating Disorder" && line.hours === 2)).toBe(true);
  });

  it("puts the specialist cards and a Dock button on My sites", () => {
    const page = readFileSync(resolve(process.cwd(), "src/app/(app)/my-sites/page.tsx"), "utf8");
    expect(page).toMatch(/ReorderableMemberLoadCards/);
    expect(page).toMatch(/loadCapacityBoard/);
    expect(page).toMatch(/dockBySiteId/);
    const rows = readFileSync(resolve(process.cwd(), "src/components/capacity-site-rows.tsx"), "utf8");
    expect(rows).toMatch(/Hide Dock/);
    expect(rows).toMatch(/DOCK_PANEL_EMPTY/);
    expect(rows).toMatch(/Late tasks/);
    expect(rows).toMatch(/Open in Dock/);
  });
});
