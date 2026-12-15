"use client";

import { useMemo, useState } from "react";

import { addForecastClient } from "@/actions/management-forecast";
import { ForecastScopeFields } from "@/components/forecast-scope-fields";
import { FormError, SubmitButton } from "@/components/submit-button";
import { Field, inputClass } from "@/components/ui";
import { fmtDate } from "@/lib/dates";
import {
  DEFAULT_SCOPE,
  DEFAULT_SKIP_US_FEDERAL_HOLIDAYS,
  SERVICE_LINE_LABELS,
  type ImplementationScope,
} from "@/lib/estimator";
import { kickoffOrToday, recommendGoLive, type DurationSample } from "@/lib/go-live-recommendation";
import type { EstimatorWeights } from "@/lib/path-config-defaults";
import { useActionState } from "react";

export function NewSiteForm({
  durationSamples,
  exclusions,
  estimator,
  lineLabels = SERVICE_LINE_LABELS,
}: {
  durationSamples: DurationSample[];
  exclusions: string[];
  estimator?: EstimatorWeights;
  lineLabels?: Record<string, string>;
}) {
  const [state, action] = useActionState(addForecastClient, {});
  const [scope, setScope] = useState<ImplementationScope>(DEFAULT_SCOPE);
  const [kickoff, setKickoff] = useState("");

  const recommendation = useMemo(() => {
    const start = kickoffOrToday(kickoff ? new Date(`${kickoff}T12:00:00.000Z`) : null);
    return recommendGoLive({
      scope,
      kickoffDate: start,
      samples: durationSamples,
      exclusions,
      skipUsFederalHolidays: DEFAULT_SKIP_US_FEDERAL_HOLIDAYS,
      estimator,
    });
  }, [scope, kickoff, durationSamples, exclusions, estimator]);

  const chosen = recommendation.scenarios.find((row) => row.scenario === "TYPICAL") ?? recommendation.scenarios[1];
  const hours = chosen?.estimatedHours ?? recommendation.hours.totalHours;

  return (
    <form action={action} className="space-y-4 px-4 pb-4">
      <input type="hidden" name="estimateScope" value="1" />
      <input type="hidden" name="discoveryScenario" value="TYPICAL" />
      <input type="hidden" name="skipUsFederalHolidays" value="on" />
      <FormError error={state.error} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Site code" htmlFor="new-site-code" hint="Unique. This is the roster row.">
          <input id="new-site-code" name="acronym" required placeholder="CEDAR" className={`${inputClass} uppercase`} />
        </Field>
        <Field label="Customer name" htmlFor="new-site-name">
          <input id="new-site-name" name="accountName" required placeholder="CEDAR Health" className={inputClass} />
        </Field>
      </div>
      <Field label="Kickoff" htmlFor="new-site-kickoff" hint="Blank uses today.">
        <input
          id="new-site-kickoff"
          name="kickoffDate"
          type="date"
          value={kickoff}
          onChange={(event) => setKickoff(event.target.value)}
          className={inputClass}
        />
      </Field>
      <ForecastScopeFields scope={scope} onChange={setScope} lineLabels={lineLabels} idPrefix="new-" />
      <div className="grid gap-3 rounded-lg border border-border bg-surface-2 px-3 py-3 sm:grid-cols-3">
        <Estimate label="Hours" value={`${hours.toFixed(1)}h`} />
        <Estimate label="Days" value={chosen ? String(chosen.calendarDays) : "—"} />
        <Estimate label="Go-live" value={chosen ? fmtDate(chosen.goLiveDate) : "—"} />
      </div>
      <p className="text-[12px] text-ink-3">
        Typical pace. Billing setup is included in the hours. Pipeline stays off weekly load.
      </p>
      <SubmitButton size="sm">Add site</SubmitButton>
    </form>
  );
}

function Estimate({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">{label}</div>
      <div className="mt-0.5 text-[15px] font-semibold tabular-nums text-ink">{value}</div>
    </div>
  );
}
