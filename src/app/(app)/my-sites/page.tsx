import { Suspense } from "react";

import { listEngagements } from "@/actions/management-engagements";
import { PageHeader } from "@/components/ui";
import { dockPanelLines, findDockScrapeSite } from "@/lib/dock-panel";
import { loadDockDeliveryBoard } from "@/lib/dock-delivery-store";
import { belongsOnMySites, mySitePeople, presentMySite, type MySiteSource } from "@/lib/my-sites";
import { requirePortfolioAccess } from "@/lib/guard";

import { MySitesBoard } from "./my-sites-board";

export const dynamic = "force-dynamic";
export const metadata = { title: "My sites" };

export default async function MySitesPage() {
  await requirePortfolioAccess();
  const asOf = new Date();
  const [engagements, board] = await Promise.all([listEngagements(), loadDockDeliveryBoard(asOf)]);
  const scrape = board?.rows ?? [];
  const sources: MySiteSource[] = engagements
    .filter((row) =>
      belongsOnMySites(
        {
          projectStatus: row.projectStatus,
          capacityHandoffOn: row.capacityHandoffOn,
          effectivePrismStatus: row.effectivePrismStatus,
        },
        asOf,
      ),
    )
    .map((row) => {
      const site = findDockScrapeSite([row.crmAcronym, row.code], scrape);
      return {
        id: row.id,
        siteName: row.customerName?.trim() || row.name,
        acronym: row.acronym,
        phase: row.currentPhase,
        goLive: row.targetGoLiveDate,
        status: row.effectivePrismStatus,
        handoff: row.capacityHandoffOn,
        projectStatus: row.projectStatus,
        effectivePrismStatus: row.effectivePrismStatus,
        leadId: row.leadId,
        leadName: row.leadName,
        coLeadId: row.coLeadId,
        coLeadName: row.coLeadName,
        thirdId: row.thirdSpecialistId,
        thirdName: row.thirdSpecialistName,
        dockLines: dockPanelLines(
          site
            ? { acronym: site.acronym, overdueTaskCount: site.overdueTaskCount, threads: site.threads }
            : null,
        ),
      };
    });
  const rows = sources.map((source) => presentMySite(source, asOf));
  const people = mySitePeople(rows, sources);

  return (
    <div className="space-y-4" data-page-width="full">
      <PageHeader title="My sites" subtitle="Every site, who has it, and when it goes live." />
      <Suspense fallback={null}>
        <MySitesBoard rows={rows} people={people} />
      </Suspense>
    </div>
  );
}
