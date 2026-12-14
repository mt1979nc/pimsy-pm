"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { EmptyState, inputClass } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  isHiddenRosterStatusTab,
  isRosterHandedOff,
  nextRosterSort,
  parseRosterQuery,
  rosterPeople,
  rosterQueryString,
  viewRosterRows,
  type RosterQuery,
  type RosterSortColumn,
  type RosterStage,
} from "@/lib/roster-view";
import { EngagementRosterTable, type EngagementRow } from "./engagement-roster-table";

export function RosterBoard({
  rows,
  statuses,
}: {
  rows: EngagementRow[];
  statuses: { key: string; label: string }[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const parsed = parseRosterQuery(params);
  const query = statuses.some((status) => status.key === parsed.status) || parsed.status === "all"
    ? parsed
    : { ...parsed, status: "all" };
  const asOf = new Date();
  const visible = viewRosterRows(rows, query, asOf);
  const people = rosterPeople(rows);
  const inStage = rows.filter((row) => {
    const handedOff = isRosterHandedOff(row, asOf);
    if (query.stage === "handed-off") return handedOff;
    if (query.stage === "all") return true;
    return !handedOff;
  });
  const counts = new Map<string, number>([["all", inStage.length]]);
  for (const row of inStage) {
    counts.set(row.effectivePrismStatus, (counts.get(row.effectivePrismStatus) ?? 0) + 1);
  }
  const filters = [
    { key: "all", label: "All" },
    ...statuses.filter((status) => !isHiddenRosterStatusTab(status.key)),
  ];
  const stages: { key: RosterStage; label: string; count: number }[] = [
    { key: "active", label: "Active", count: rows.filter((row) => !isRosterHandedOff(row, asOf)).length },
    { key: "handed-off", label: "Handed off", count: rows.filter((row) => isRosterHandedOff(row, asOf)).length },
    { key: "all", label: "All", count: rows.length },
  ];

  function push(next: RosterQuery) {
    router.replace(`/management/engagements${rosterQueryString(next)}`, { scroll: false });
  }

  function sortBy(column: RosterSortColumn) {
    push(nextRosterSort(query, column));
  }

  const dirty = Boolean(
    query.q || query.owner || query.sort || (query.status && query.status !== "all") || query.stage !== "active",
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface-2 p-1" role="group" aria-label="Roster stage">
        {stages.map((stage) => (
          <button
            key={stage.key}
            type="button"
            onClick={() => push({ ...query, stage: stage.key })}
            className={cn(
              "rounded-md px-2.5 py-1 text-[12.5px] font-medium",
              query.stage === stage.key ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink",
            )}
          >
            {stage.label}
            <span className="ml-1 tabular-nums text-ink-3">{stage.count}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface-2 p-1" role="group" aria-label="Prism status">
        {filters.map((filter) => (
          <button
            key={filter.key}
            type="button"
            onClick={() => push({ ...query, status: filter.key })}
            className={cn(
              "rounded-md px-2.5 py-1 text-[12.5px] font-medium",
              query.status === filter.key ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink",
            )}
          >
            {filter.label}
            <span className="ml-1 tabular-nums text-ink-3">{counts.get(filter.key) ?? 0}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-[12rem] flex-1 text-[12px] text-ink-2">
          Customer or acronym
          <input
            value={query.q}
            onChange={(event) => push({ ...query, q: event.target.value })}
            placeholder="Search"
            className={`${inputClass} mt-1`}
          />
        </label>
        <label className="min-w-[10rem] text-[12px] text-ink-2">
          Owner
          <select
            value={query.owner}
            onChange={(event) => push({ ...query, owner: event.target.value })}
            className={`${inputClass} mt-1`}
          >
            <option value="">Any</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </label>
        {dirty ? (
          <button
            type="button"
            className="mb-1 text-[12.5px] font-medium text-brand hover:underline"
            onClick={() => push({ q: "", owner: "", status: "all", stage: "active", sort: null, dir: "asc" })}
          >
            Clear
          </button>
        ) : null}
      </div>
      {visible.length === 0 ? (
        <EmptyState title="No implementations in this filter" description="Change the search, or clear it." />
      ) : (
        <EngagementRosterTable rows={visible} sort={query.sort} dir={query.dir} onSort={sortBy} />
      )}
    </div>
  );
}
