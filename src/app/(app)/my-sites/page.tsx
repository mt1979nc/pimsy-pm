import { PageHeader } from "@/components/ui";
import { ReorderableMemberLoadCards } from "@/components/reorderable-member-cards";
import { dockPanelLines, findDockScrapeSite, type DockPanelLine } from "@/lib/dock-panel";
import { loadCapacityBoard } from "@/lib/capacity-board";
import { loadDockDeliveryBoard } from "@/lib/dock-delivery-store";
import { memberLoadsFromForecast } from "@/lib/forecast";
import { loadCapacityForecast } from "@/lib/forecast-data";
import { requirePortfolioAccess } from "@/lib/guard";
import type { CapacitySiteRow } from "@/lib/capacity-phase";

export const dynamic = "force-dynamic";
export const metadata = { title: "My sites" };

function dockForSites(sites: CapacitySiteRow[], scrape: { acronym: string; overdueTaskCount: number | null; threads: { url: string | null }[] }[]) {
  const dockBySiteId: Record<string, DockPanelLine[]> = {};
  for (const site of sites) {
    if (dockBySiteId[site.id]) continue;
    const hit = findDockScrapeSite([site.acronym], scrape);
    dockBySiteId[site.id] = dockPanelLines(
      hit ? { acronym: hit.acronym, overdueTaskCount: hit.overdueTaskCount, threads: hit.threads } : null,
    );
  }
  return dockBySiteId;
}

export default async function MySitesPage() {
  await requirePortfolioAccess();
  const forecast = await loadCapacityForecast(12);
  const [board, dock] = await Promise.all([loadCapacityBoard(forecast), loadDockDeliveryBoard()]);
  const sites = [...Object.values(board.sitesByMember).flat(), ...board.unassigned];
  const dockBySiteId = dockForSites(sites, dock?.rows ?? []);

  return (
    <div className="space-y-4" data-page-width="full">
      <PageHeader title="My sites" subtitle="Each person's sites, phase, go-live, and this week's load." />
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
