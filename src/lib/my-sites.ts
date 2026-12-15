/**
 * Director home. One row per active site, grouped by the lead.
 * Pipeline sites stay on New sites. Handed-off sites stay on the Roster.
 * Nothing here writes, and the phase guess from Team capacity is not shown.
 */

import { chicagoDayKey } from "@/lib/dates";
import type { DockPanelLine } from "@/lib/dock-panel";
import { isRosterHandedOff, rosterHandoffDay } from "@/lib/roster-view";

const PHASE_LABELS: Record<string, string> = {
  kickoff: "Kickoff",
  discovery: "Discovery",
  config: "Setup",
  training: "Training",
  pregolive: "Almost live",
  complete: "Done",
};

const STATUS_LABELS: Record<string, string> = {
  active: "On track",
  stalled: "Stuck",
  special: "Special",
  "pre-kickoff": "Not started",
  pipeline: "Not started",
  "pre-go-live": "Almost live",
};

export type MySiteSource = {
  id: string;
  siteName: string;
  acronym: string;
  phase: string | null;
  goLive: Date | string | null;
  status: string;
  handoff: Date | string | null;
  projectStatus: string | null;
  effectivePrismStatus: string;
  leadId: string | null;
  leadName: string | null;
  coLeadId: string | null;
  coLeadName: string | null;
  thirdId: string | null;
  thirdName: string | null;
  dockLines: DockPanelLine[];
};

export type MySitePerson = { id: string; name: string };

export type MySiteRow = {
  id: string;
  siteName: string;
  acronym: string;
  phase: string;
  goLive: string;
  goLiveDay: string | null;
  daysLeft: string;
  daysTone: "late" | "soon" | "none";
  status: string;
  handoff: string;
  who: string;
  leadId: string | null;
  coLeadId: string | null;
  thirdId: string | null;
  dockLines: DockPanelLine[];
};

export type MySiteGroup = {
  id: string;
  name: string;
  rows: MySiteRow[];
};

type Assignment = {
  projectStatus?: string | null;
  capacityHandoffOn?: Date | string | null;
  effectivePrismStatus: string;
};

export function mySitePhaseLabel(phase: string | null | undefined): string {
  const key = phase?.trim() ?? "";
  if (!key) return "Not set";
  return PHASE_LABELS[key] ?? key;
}

export function mySiteStatusLabel(status: string, extraLabels?: Readonly<Record<string, string>>): string {
  const key = status.trim();
  if (STATUS_LABELS[key]) return STATUS_LABELS[key];
  return extraLabels?.[key] ?? (key || "—");
}

export function calendarDay(value: Date | string | null | undefined): string | null {
  return rosterHandoffDay(value);
}

export function daysFromToday(day: string | null, asOf: Date): number | null {
  if (!day) return null;
  const today = chicagoDayKey(asOf);
  const from = Date.parse(`${today}T00:00:00Z`);
  const to = Date.parse(`${day}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
  return Math.round((to - from) / 86400000);
}

export function formatCalendarDay(day: string | null): string {
  if (!day) return "—";
  const [year, month, date] = day.split("-").map(Number);
  if (!year || !month || !date) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, date, 12)));
}

export function daysLeftLabel(day: string | null, asOf: Date): { text: string; tone: "late" | "soon" | "none" } {
  const n = daysFromToday(day, asOf);
  if (n == null) return { text: "—", tone: "none" };
  if (n < 0) return { text: `${Math.abs(n)} late`, tone: "late" };
  if (n === 0) return { text: "Today", tone: "soon" };
  if (n <= 30) return { text: String(n), tone: "soon" };
  return { text: String(n), tone: "none" };
}

export function belongsOnMySites(row: Assignment, asOf: Date = new Date()): boolean {
  if (row.effectivePrismStatus === "pipeline") return false;
  return !isRosterHandedOff(
    { projectStatus: row.projectStatus, capacityHandoffOn: row.capacityHandoffOn },
    asOf,
  );
}

export function belongsOnNewSites(row: Assignment, asOf: Date = new Date()): boolean {
  if (row.effectivePrismStatus !== "pipeline") return false;
  return !isRosterHandedOff(
    { projectStatus: row.projectStatus, capacityHandoffOn: row.capacityHandoffOn },
    asOf,
  );
}

function whoNames(row: Pick<MySiteSource, "leadName" | "coLeadName" | "thirdName">): string[] {
  return [row.leadName, row.coLeadName, row.thirdName]
    .map((name) => name?.trim() ?? "")
    .filter((name) => name.length > 0);
}

export function presentMySite(row: MySiteSource, asOf: Date): MySiteRow {
  const goLiveDay = calendarDay(row.goLive);
  const handoffDay = calendarDay(row.handoff);
  const days = daysLeftLabel(goLiveDay, asOf);
  const names = whoNames(row);
  return {
    id: row.id,
    siteName: row.siteName,
    acronym: row.acronym,
    phase: mySitePhaseLabel(row.phase),
    goLive: formatCalendarDay(goLiveDay),
    goLiveDay,
    daysLeft: days.text,
    daysTone: days.tone,
    status: mySiteStatusLabel(row.status),
    handoff: formatCalendarDay(handoffDay),
    who: names.length > 0 ? names.join(", ") : "No one yet",
    leadId: row.leadId,
    coLeadId: row.coLeadId,
    thirdId: row.thirdId,
    dockLines: row.dockLines,
  };
}

export function mySitePeople(rows: readonly MySiteRow[], sources: readonly MySiteSource[]): MySitePerson[] {
  const names = new Map<string, string>();
  for (const source of sources) {
    const pairs: [string | null, string | null][] = [
      [source.leadId, source.leadName],
      [source.coLeadId, source.coLeadName],
      [source.thirdId, source.thirdName],
    ];
    for (const [id, name] of pairs) {
      const label = name?.trim();
      if (id && label) names.set(id, label);
    }
  }
  const seen = new Set<string>();
  for (const row of rows) {
    if (row.leadId) seen.add(row.leadId);
    if (row.coLeadId) seen.add(row.coLeadId);
    if (row.thirdId) seen.add(row.thirdId);
  }
  return [...seen]
    .map((id) => ({ id, name: names.get(id) ?? "No name" }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

function compareRows(a: MySiteRow, b: MySiteRow): number {
  if (a.goLiveDay && b.goLiveDay && a.goLiveDay !== b.goLiveDay) return a.goLiveDay < b.goLiveDay ? -1 : 1;
  if (a.goLiveDay && !b.goLiveDay) return -1;
  if (!a.goLiveDay && b.goLiveDay) return 1;
  return a.siteName.localeCompare(b.siteName) || a.acronym.localeCompare(b.acronym);
}

function assignedTo(row: MySiteRow, personId: string): boolean {
  return row.leadId === personId || row.coLeadId === personId || row.thirdId === personId;
}

/** Everyone groups by the lead, once per site. A person filter includes co-leads. */
export function groupMySites(
  rows: readonly MySiteRow[],
  personId: string,
  people: readonly MySitePerson[],
): MySiteGroup[] {
  const sorted = (list: readonly MySiteRow[]) => [...list].sort(compareRows);
  if (personId) {
    const mine = sorted(rows.filter((row) => assignedTo(row, personId)));
    if (mine.length === 0) return [];
    const person = people.find((item) => item.id === personId);
    return [{ id: personId, name: person?.name ?? "No name", rows: mine }];
  }
  const groups = new Map<string, MySiteGroup>();
  for (const row of rows) {
    const id = row.leadId ?? "";
    const name = row.leadId ? (people.find((item) => item.id === row.leadId)?.name ?? "No name") : "No one yet";
    const group = groups.get(id) ?? { id, name, rows: [] };
    group.rows.push(row);
    groups.set(id, group);
  }
  return [...groups.values()]
    .map((group) => ({ ...group, rows: sorted(group.rows) }))
    .sort((a, b) => {
      if (!a.id) return 1;
      if (!b.id) return -1;
      return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
    });
}
