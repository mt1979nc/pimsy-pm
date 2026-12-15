"use client";

import Link from "next/link";
import { useState } from "react";

export type NotificationItem = {
  id: string;
  title: string;
  body: string | null;
  linkUrl: string | null;
};

export function NotificationMenu({
  items,
  unread,
  inboxHref,
  inboxUnread = 0,
}: {
  items: NotificationItem[];
  unread: number;
  inboxHref: string | null;
  inboxUnread?: number;
}) {
  const [open, setOpen] = useState(false);
  const label = unread > 0 ? `Alerts, ${unread} unread` : "Alerts";

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-white hover:bg-white/10"
      >
        <BellIcon />
        <span className="hidden sm:inline">Alerts</span>
        {unread > 0 ? (
          <span className="rounded-full bg-ehr-gold px-1.5 text-[11px] font-semibold leading-4 text-[#113c64]">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 z-40 mt-1 w-[22rem] max-w-[calc(100vw-1.5rem)] rounded-lg border border-border bg-surface text-ink shadow-none">
          <p className="border-b border-border px-3 py-2 text-[12px] font-semibold text-ink-3">Alerts</p>
          {items.length === 0 ? (
            <p className="px-3 py-3 text-[13px] text-ink-3">No alerts yet.</p>
          ) : (
            <ul className="max-h-80 overflow-auto">
              {items.map((item) => (
                <li key={item.id} className="border-b border-border last:border-b-0">
                  {item.linkUrl ? (
                    <Link href={item.linkUrl} className="block px-3 py-2 hover:bg-surface-2" onClick={() => setOpen(false)}>
                      <span className="block text-[13px] font-medium text-ink">{item.title}</span>
                      {item.body ? <span className="block text-[12px] text-ink-3">{item.body}</span> : null}
                    </Link>
                  ) : (
                    <div className="px-3 py-2">
                      <span className="block text-[13px] font-medium text-ink">{item.title}</span>
                      {item.body ? <span className="block text-[12px] text-ink-3">{item.body}</span> : null}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {inboxHref ? (
            <Link href={inboxHref} className="block border-t border-border px-3 py-2 text-[12.5px] font-medium text-brand hover:underline">
              Messages{inboxUnread > 0 ? ` (${inboxUnread > 99 ? "99+" : inboxUnread})` : ""}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function BellIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </svg>
  );
}
