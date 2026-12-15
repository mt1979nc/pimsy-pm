/**
 * Pages a director used to open from the sidebar or the Prism tabs.
 * The simple menu hides them. Settings → More links each one at the same URL.
 */

import { PRISM_NAV } from "@/lib/area-nav";
import { staffSidebarSections, type StaffSidebarItem } from "@/lib/staff-sidebar";

export function directorMoreLinks(input: {
  showDayToDay: boolean;
  showTemplates: boolean;
  showArchivedModules: boolean;
}): StaffSidebarItem[] {
  const sections = staffSidebarSections({
    unread: 0,
    showPortfolio: true,
    showTemplates: input.showTemplates,
    showDayToDay: input.showDayToDay,
    showArchivedModules: input.showArchivedModules,
  });
  const items = sections.flatMap((section) => section.items).filter((item) => item.href !== "/settings");
  if (!items.some((item) => item.href === "/management/engagements")) {
    const roster = PRISM_NAV.find((item) => item.href === "/management/engagements");
    const link = { href: "/management/engagements", label: roster?.label ?? "Roster" };
    const analysis = items.findIndex((item) => item.href === "/management/analysis");
    if (analysis >= 0) items.splice(analysis, 0, link);
    else items.push(link);
  }
  return items;
}
