import Link from "next/link";

import { listEngagements } from "@/actions/management-engagements";
import { ForecastAddClientForm } from "@/app/(app)/management/_components/forecast-add-client-form";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { requirePortfolioAccess } from "@/lib/guard";
import { belongsOnNewSites, calendarDay, formatCalendarDay } from "@/lib/my-sites";

export const dynamic = "force-dynamic";
export const metadata = { title: "New sites" };

export default async function NewSitesPage() {
  await requirePortfolioAccess();
  const asOf = new Date();
  const engagements = await listEngagements();
  const rows = engagements
    .filter((row) =>
      belongsOnNewSites(
        {
          projectStatus: row.projectStatus,
          capacityHandoffOn: row.capacityHandoffOn,
          effectivePrismStatus: row.effectivePrismStatus,
        },
        asOf,
      ),
    )
    .map((row) => ({
      id: row.id,
      siteName: row.customerName?.trim() || row.name,
      acronym: row.acronym,
      who: row.leadName?.trim() || "No one yet",
      goLive: formatCalendarDay(calendarDay(row.targetGoLiveDate)),
    }))
    .sort((a, b) => a.siteName.localeCompare(b.siteName) || a.acronym.localeCompare(b.acronym));

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title="New sites"
        subtitle="Add a site you might take on. It stays here until someone is assigned."
      />
      <Card>
        <CardHeader title="Add a site" subtitle="Site code and customer name. The same code is not added twice." />
        <ForecastAddClientForm returnTo="/new-sites" />
      </Card>
      <Card>
        <CardHeader title="Not started yet" />
        {rows.length === 0 ? (
          <p className="px-4 py-4 text-[13px] text-ink-3">No new sites yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-3">
                  <th className="px-4 py-2">Site</th>
                  <th className="px-4 py-2">Who</th>
                  <th className="px-4 py-2">Go-live</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-border last:border-b-0">
                    <td className="px-4 py-2">
                      <span className="block font-semibold text-ink">{row.siteName}</span>
                      <span className="block text-[12px] text-ink-3">{row.acronym}</span>
                    </td>
                    <td className="px-4 py-2 text-ink-2">{row.who}</td>
                    <td className="px-4 py-2 text-ink-2">{row.goLive}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="text-[13px]">
        <Link href="/management/engagements/new" className="font-medium text-brand hover:underline">
          Need a date first? Estimate a go-live.
        </Link>
      </p>
    </div>
  );
}
