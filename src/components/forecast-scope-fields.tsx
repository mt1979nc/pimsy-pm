"use client";

import { Field, inputClass } from "@/components/ui";
import { SERVICE_LINE_LABELS, type ImplementationScope } from "@/lib/estimator";

/**
 * The Forecast+ scope inputs. New sites and Add to roster share this list
 * so the checkboxes, weights, and saved fields stay the same.
 */
export function ForecastScopeFields({
  scope,
  onChange,
  lineLabels = SERVICE_LINE_LABELS,
  idPrefix = "",
}: {
  scope: ImplementationScope;
  onChange: (next: ImplementationScope) => void;
  lineLabels?: Record<string, string>;
  idPrefix?: string;
}) {
  const lineKeys = Object.keys(lineLabels);

  function toggleServiceLine(key: string) {
    onChange({
      ...scope,
      serviceLines: scope.serviceLines.includes(key)
        ? scope.serviceLines.filter((line) => line !== key)
        : [...scope.serviceLines, key],
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Users" htmlFor={`${idPrefix}userCount`}>
          <input
            id={`${idPrefix}userCount`}
            name="userCount"
            type="number"
            min={1}
            value={scope.userCount}
            onChange={(e) => onChange({ ...scope, userCount: Number(e.target.value) || 1 })}
            className={inputClass}
          />
        </Field>
        <Field label="Locations" htmlFor={`${idPrefix}locationCount`}>
          <input
            id={`${idPrefix}locationCount`}
            name="locationCount"
            type="number"
            min={1}
            value={scope.locationCount}
            onChange={(e) => onChange({ ...scope, locationCount: Number(e.target.value) || 1 })}
            className={inputClass}
          />
        </Field>
        <Field label="Form pages" htmlFor={`${idPrefix}formPageCount`}>
          <input
            id={`${idPrefix}formPageCount`}
            name="formPageCount"
            type="number"
            min={0}
            value={scope.formPageCount}
            onChange={(e) => onChange({ ...scope, formPageCount: Number(e.target.value) || 0 })}
            className={inputClass}
          />
        </Field>
        <Field label="Trainings / wk" htmlFor={`${idPrefix}trainingsPerWeek`}>
          <input
            id={`${idPrefix}trainingsPerWeek`}
            name="trainingsPerWeek"
            type="number"
            min={0}
            value={scope.trainingsPerWeek}
            onChange={(e) => onChange({ ...scope, trainingsPerWeek: Number(e.target.value) || 0 })}
            className={inputClass}
          />
        </Field>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {lineKeys.map((key) => (
          <label key={key} className="flex items-center gap-1.5 text-[12.5px] text-ink-2">
            <input
              type="checkbox"
              name="serviceLines"
              value={key}
              checked={scope.serviceLines.includes(key)}
              onChange={() => toggleServiceLine(key)}
            />
            {lineLabels[key]}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-[12.5px] text-ink-2">
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            name="stateCompliance"
            checked={scope.stateCompliance}
            onChange={(e) => onChange({ ...scope, stateCompliance: e.target.checked })}
          />
          State compliance
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            name="minimalOrgStructure"
            checked={scope.minimalOrgStructure}
            onChange={(e) => onChange({ ...scope, minimalOrgStructure: e.target.checked })}
          />
          Minimal org structure
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            name="intakeAssistant"
            checked={scope.intakeAssistant}
            onChange={(e) => onChange({ ...scope, intakeAssistant: e.target.checked })}
          />
          Intake Assistant
        </label>
      </div>
    </div>
  );
}
