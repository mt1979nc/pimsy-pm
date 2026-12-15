"use client";

import { useActionState } from "react";

import { addForecastClient } from "@/actions/management-forecast";
import { FormError, SubmitButton } from "@/components/submit-button";
import { Field, inputClass } from "@/components/ui";

/** Acronym and customer name. The save creates the engagement the Roster lists. */
export function ForecastAddClientForm({ returnTo }: { returnTo?: "/new-sites" }) {
  const [state, action] = useActionState(addForecastClient, {});
  const plain = returnTo === "/new-sites";
  const acronymId = plain ? "new-site-code" : "forecast-acronym";
  const accountId = plain ? "new-site-name" : "forecast-account";

  return (
    <form action={action} className="space-y-3 px-4 pb-4">
      {plain ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={plain ? "Site code" : "Acronym"} htmlFor={acronymId} hint="Unique. This is the roster row.">
          <input
            id={acronymId}
            name="acronym"
            required
            placeholder="CEDAR"
            className={`${inputClass} uppercase`}
          />
        </Field>
        <Field label={plain ? "Customer name" : "Customer"} htmlFor={accountId}>
          <input
            id={accountId}
            name="accountName"
            required
            placeholder="CEDAR Health"
            className={inputClass}
          />
        </Field>
      </div>
      <FormError error={state.error} />
      <SubmitButton size="sm">{plain ? "Add site" : "Add client"}</SubmitButton>
    </form>
  );
}
