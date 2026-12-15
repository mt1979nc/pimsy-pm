"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { DOCK_PANEL_EMPTY, type DockPanelLine } from "@/lib/dock-panel";
import { groupMySites, type MySitePerson, type MySiteRow } from "@/lib/my-sites";
import { cn } from "@/lib/cn";
import { inputClass } from "@/components/ui";

export function MySitesBoard({
  rows,
  people,
}: {
  rows: MySiteRow[];
  people: MySitePerson[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const person = people.some((item) => item.id === params.get("person")) ? (params.get("person") ?? "") : "";
  const requested = params.get("site") ?? "";
  const groups = groupMySites(rows, person, people);
  const visible = new Set(groups.flatMap((group) => group.rows.map((row) => row.id)));
  const openId = visible.has(requested) ? requested : "";
  const open = rows.find((row) => row.id === openId) ?? null;

  function push(next: { person: string; site: string }) {
    const query = new URLSearchParams();
    if (next.person) query.set("person", next.person);
    if (next.site) query.set("site", next.site);
    const text = query.toString();
    router.replace(text ? `/my-sites?${text}` : "/my-sites", { scroll: false });
  }

  return (
    <div className="space-y-3">
      <label className="block max-w-xs text-[12px] text-ink-2">
        Show
        <select
          value={person}
          onChange={(event) => push({ person: event.target.value, site: "" })}
          className={`${inputClass} mt-1`}
        >
          <option value="">Everyone</option>
          {people.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>

      {groups.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface px-4 py-6 text-[13px] text-ink-3">
          {person ? "No sites for this person." : "No sites yet."}
        </p>
      ) : (
        <div className={cn("grid items-start gap-4", open && "lg:grid-cols-[minmax(0,1fr)_280px]")}>
          <div className="min-w-0 overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full min-w-[720px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-3">
                  <th className="px-3 py-2">Site</th>
                  <th className="px-3 py-2">Phase</th>
                  <th className="px-3 py-2">Go-live</th>
                  <th className="px-3 py-2 text-right">Days left</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Handoff</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <GroupRows
                    key={group.id || "none"}
                    name={group.name}
                    rows={group.rows}
                    openId={openId}
                    onOpen={(id) => push({ person, site: id === openId ? "" : id })}
                  />
                ))}
              </tbody>
            </table>
          </div>
          {open ? <SitePanel row={open} /> : null}
        </div>
      )}
    </div>
  );
}

function GroupRows({
  name,
  rows,
  openId,
  onOpen,
}: {
  name: string;
  rows: MySiteRow[];
  openId: string;
  onOpen: (id: string) => void;
}) {
  return (
    <>
      <tr className="border-b border-border bg-surface-2/70">
        <td colSpan={6} className="px-3 py-1.5 text-[12.5px] font-semibold text-ink">
          {name} · {rows.length} {rows.length === 1 ? "site" : "sites"}
        </td>
      </tr>
      {rows.map((row) => {
        const selected = row.id === openId;
        return (
          <tr
            key={row.id}
            className={cn("border-b border-border last:border-b-0", selected ? "bg-brand-soft/70" : "hover:bg-surface-2/50")}
          >
            <td className="px-3 py-2">
              <button
                type="button"
                onClick={() => onOpen(row.id)}
                className="text-left"
                aria-expanded={selected}
              >
                <span className="block font-semibold text-ink">{row.siteName}</span>
                <span className="block text-[12px] text-ink-3">{row.acronym}</span>
              </button>
            </td>
            <td className="px-3 py-2 text-ink-2">{row.phase}</td>
            <td className="px-3 py-2 text-ink-2">{row.goLive}</td>
            <td
              className={cn(
                "px-3 py-2 text-right tabular-nums",
                row.daysTone === "late" && "font-semibold text-red",
                row.daysTone === "soon" && "font-semibold text-amber",
                row.daysTone === "none" && "text-ink-2",
              )}
            >
              {row.daysLeft}
            </td>
            <td className="px-3 py-2 text-ink-2">{row.status}</td>
            <td className="px-3 py-2 text-ink-2">{row.handoff}</td>
          </tr>
        );
      })}
    </>
  );
}

function SitePanel({ row }: { row: MySiteRow }) {
  const facts: [string, string][] = [
    ["Who", row.who],
    ["Phase", row.phase],
    ["Go-live", row.goLive],
    ["Days left", row.daysLeft],
    ["Status", row.status],
    ["Handoff", row.handoff],
  ];
  return (
    <aside className="rounded-xl border border-border bg-surface p-4" aria-label={row.siteName}>
      <h2 className="text-[16px] font-semibold text-ink">{row.siteName}</h2>
      <p className="text-[12px] text-ink-3">{row.acronym}</p>
      <dl className="mt-3 space-y-2">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">{label}</dt>
            <dd className="text-[13.5px] text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 border-t border-border pt-3">
        <h3 className="text-[13px] font-semibold text-ink">From Dock</h3>
        <DockLines lines={row.dockLines} />
      </div>
    </aside>
  );
}

function DockLines({ lines }: { lines: DockPanelLine[] }) {
  if (lines.length === 0) {
    return <p className="mt-1 text-[13px] text-ink-3">{DOCK_PANEL_EMPTY}</p>;
  }
  return (
    <div className="mt-1 space-y-1 text-[13.5px] text-ink">
      {lines.map((line) =>
        line.kind === "late" ? (
          <p key="late">
            Late tasks {line.count}
          </p>
        ) : (
          <p key="open">
            <a href={line.href} target="_blank" rel="noreferrer" className="font-medium text-brand hover:underline">
              Open in Dock
            </a>
          </p>
        ),
      )}
    </div>
  );
}
