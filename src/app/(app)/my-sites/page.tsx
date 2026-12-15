import { PageHeader } from "@/components/ui";
import { ReorderableMemberLoadCards } from "@/components/reorderable-member-cards";
import type { SiteDockView } from "@/components/capacity-site-rows";
import { dockPanelLines, findDockScrapeSite } from "@/lib/dock-panel";
import { loadCapacityBoard } from "@/lib/capacity-board";
import { loadDockDeliveryBoard } from "@/lib/dock-delivery-store";
import { dockSiteStatus, formatDockAsOf } from "@/lib/dock-site-status";
import { memberLoadsFromForecast } from "@/lib/forecast";
import { loadCapacityForecast } from "@/lib/forecast-data";
import { requirePortfolioAccess } from "@/lib/guard";
import type { CapacitySiteRow } from "@/lib/capacity-phase";

export const dynamic = "force-dynamic";
export const metadata = { title: "My sites" };

function dockForSites(
  sites: CapacitySiteRow[],
  scrape: {
    acronym: string;
    overdueTaskCount: number | null;
    waitingOnPimsy: number;
    threads: { url: string | null; waitingOn: string }[];
  }[],
  asOf: Date,
) {
  const dockBySiteId: Record<string, SiteDockView> = {};
  for (const site of sites) {
    if (dockBySiteId[site.id]) continue;
    const hit = findDockScrapeSite([site.acronym], scrape);
    const fromThreads = hit ? hit.threads.filter((thread) => thread.waitingOn === "pimsy").length : 0;
    const waitingOnPimsy = hit ? Math.max(fromThreads, hit.waitingOnPimsy) : 0;
    dockBySiteId[site.id] = {
      lines: dockPanelLines(
        hit ? { acronym: hit.acronym, overdueTaskCount: hit.overdueTaskCount, threads: hit.threads } : null,
      ),
      status: dockSiteStatus({
        goLiveDay: site.targetGoLive || null,
        handedOff: false,
        dock: hit
          ? { overdueTaskCount: hit.overdueTaskCount, waitingOnPimsy }
          : null,
        asOf,
      }),
    };
  }
  return dockBySiteId;
}

export default async function MySitesPage() {
  await requirePortfolioAccess();
  const asOf = new Date();
  const forecast = await loadCapacityForecast(12);
  const [board, dock] = await Promise.all([loadCapacityBoard(forecast, asOf), loadDockDeliveryBoard(asOf)]);
  const sites = [...Object.values(board.sitesByMember).flat(), ...board.unassigned];
  const dockBySiteId = dockForSites(sites, dock?.rows ?? [], asOf);

  return (
    <div className="space-y-4" data-page-width="full">
      <PageHeader title="My sites" subtitle="Each person's sites, phase, go-live, and this week's load." />
      {dock?.retrievedAt ? <p className="text-[12.5px] text-ink-3">{formatDockAsOf(dock.retrievedAt)}</p> : null}
      <ReorderableMemberLoadCards
        members={memberLoadsFromForecast(forecast)}
        sitesByMember={board.sitesByMember}
        unassignedSites={board.unassigned}
        dockBySiteId={dockBySiteId}
        heading={null}
      />
    </div>
  );
}
