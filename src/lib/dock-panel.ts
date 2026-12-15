/**
 * Dock lines on My sites. The morning scrape is the only source.
 * PATH does not call Dock from this screen.
 *
 * The scrape stores a late-task count and, on each thread, a Dock URL.
 * It does not store a tasks-done percent or the last time a customer opened
 * the workspace. Those two proposed lines are omitted. A missing count or a
 * missing link is omitted too. An empty result is "No Dock data yet".
 */

export const DOCK_PANEL_EMPTY = "No Dock data yet";

/** Proposed lines the scrape cannot fill. The panel never shows these. */
export const DOCK_PANEL_DROPPED = ["Tasks done", "Customer last opened"] as const;

export type DockScrapeThread = {
  url?: string | null;
};

export type DockScrapeSite = {
  acronym: string;
  overdueTaskCount: number | null;
  threads: readonly DockScrapeThread[];
};

export type DockPanelLine =
  | { kind: "late"; label: "Late tasks"; count: number }
  | { kind: "open"; label: "Open in Dock"; href: string };

export function dockHttpUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (!/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}

/** First real Dock link on the site's threads. The department view URL is not a site link. */
export function dockSiteUrl(threads: readonly DockScrapeThread[]): string | null {
  for (const thread of threads) {
    const href = dockHttpUrl(thread.url);
    if (href) return href;
  }
  return null;
}

/**
 * Lines the scrape actually holds for one matched site.
 * No row, a null late-task count, and no thread link each drop their line.
 */
export function dockPanelLines(site: DockScrapeSite | null | undefined): DockPanelLine[] {
  if (!site) return [];
  const lines: DockPanelLine[] = [];
  if (typeof site.overdueTaskCount === "number" && Number.isFinite(site.overdueTaskCount)) {
    lines.push({ kind: "late", label: "Late tasks", count: site.overdueTaskCount });
  }
  const href = dockSiteUrl(site.threads);
  if (href) lines.push({ kind: "open", label: "Open in Dock", href });
  return lines;
}

/** crmAcronym first, then project code. Same order as Dock delivery. */
export function findDockScrapeSite<T extends { acronym: string }>(
  keys: readonly (string | null | undefined)[],
  sites: readonly T[],
): T | null {
  for (const key of keys) {
    const wanted = key?.trim().toUpperCase() ?? "";
    if (!wanted) continue;
    const hit = sites.find((site) => site.acronym.trim().toUpperCase() === wanted);
    if (hit) return hit;
  }
  return null;
}
