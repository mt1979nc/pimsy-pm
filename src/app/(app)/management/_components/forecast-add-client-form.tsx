"use client";

import { useActionState } from "react";

import { addForecastClient } from "@/actions/management-forecast";
import { FormError, SubmitButton } from "@/components/submit-button";
import { Field, inputClass } from "@/components/ui";

/** Acronym and customer name. The save creates the engagement the Roster lists. */
export function ForecastAddClientForm() {
  const [state, action] = useActionState(addForecastClient, {});

  return (
    <form action={action} className="space-y-3 px-4 pb-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Acronym" htmlFor="forecast-acronym" hint="Unique. This is the roster row.">
          <input
            id="forecast-acronym"
            name="acronym"
            required
            placeholder="CEDAR"
            className={`${inputClass} uppercase`}
          />
        </Field>
        <Field label="Customer" htmlFor="forecast-account">
          <input
            id="forecast-account"
            name="accountName"
            required
            placeholder="CEDAR Health"
            className={inputClass}
          />
        </Field>
      </div>
      <FormError error={state.error} />
      <SubmitButton size="sm">Add client</SubmitButton>
    </form>
  );
}
