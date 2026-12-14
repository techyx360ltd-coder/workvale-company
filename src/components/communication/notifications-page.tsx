"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import {
  listAnnouncementInbox,
  type ApiInboxAnnouncement,
  type ApiInboxAnnouncementPriority,
} from "@/lib/api";
import { toast } from "@/lib/toast";

type PriorityFilter = "all" | ApiInboxAnnouncementPriority;

function formatDateTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatChannel(channel: ApiInboxAnnouncement["channel"]) {
  if (channel === "in_app") return "In-app";
  if (channel === "email") return "Email";
  return "In-app + Email";
}

function PriorityPill({ priority }: { priority: ApiInboxAnnouncementPriority }) {
  const styles: Record<ApiInboxAnnouncementPriority, string> = {
    info: "bg-[#e8f4ff] text-[#1769ad]",
    important: "bg-[#fff4e5] text-warning",
    critical: "bg-[#fdecee] text-danger",
  };
  const labels: Record<ApiInboxAnnouncementPriority, string> = {
    info: "Info",
    important: "Important",
    critical: "Critical",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${styles[priority]}`}
    >
      {labels[priority]}
    </span>
  );
}

export function NotificationsPage() {
  const { openSidebar } = useDashboardShell();
  const [items, setItems] = useState<ApiInboxAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState<PriorityFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    try {
      const response = await listAnnouncementInbox();
      setItems(response.items);
      setSelectedId((current) => {
        if (current && response.items.some((item) => item.id === current)) {
          return current;
        }
        return response.items[0]?.id ?? null;
      });
    } catch (error) {
      toast.error(
        "Could not load notifications",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (priority !== "all" && item.priority !== priority) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        (item.authorName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, search, priority]);

  const selected =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  useEffect(() => {
    if (selected && selected.id !== selectedId) {
      setSelectedId(selected.id);
    }
  }, [selected, selectedId]);

  return (
    <>
      <Topbar
        breadcrumb="Communication / Notifications"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Notifications
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Platform announcements published for your company workspace.
          </p>
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="flex flex-col gap-3 border-b border-border px-5 py-4 lg:flex-row lg:items-center">
            <label className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search announcements…"
                className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["all", "All"],
                  ["info", "Info"],
                  ["important", "Important"],
                  ["critical", "Critical"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPriority(value)}
                  className={`rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                    priority === value
                      ? "bg-navy text-white"
                      : "bg-surface text-muted hover:text-navy"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="px-6 py-16 text-center text-sm text-muted">
              Loading notifications…
            </div>
          ) : items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <h3 className="text-lg font-semibold text-navy">
                No announcements yet
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                When Workvale publishes a notice for your company, it will show
                up here.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-muted">
              No announcements match these filters.
            </div>
          ) : (
            <div className="grid min-h-[28rem] lg:grid-cols-[minmax(0,22rem)_1fr]">
              <aside className="border-b border-border lg:border-r lg:border-b-0">
                <ul className="divide-y divide-border">
                  {filtered.map((item) => {
                    const active = selected?.id === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(item.id)}
                          className={`w-full px-5 py-4 text-left transition ${
                            active
                              ? "bg-primary/5"
                              : "hover:bg-surface"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p
                              className={`text-sm font-semibold ${
                                active ? "text-primary" : "text-navy"
                              }`}
                            >
                              {item.title}
                            </p>
                            <PriorityPill priority={item.priority} />
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-muted">
                            {item.summary}
                          </p>
                          <p className="mt-2 text-[11px] text-muted">
                            {formatDateTime(item.publishAt)}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </aside>

              <article className="px-5 py-5 sm:px-6 sm:py-6">
                {selected ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <PriorityPill priority={selected.priority} />
                      <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                        {formatChannel(selected.channel)}
                      </span>
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-navy">
                        {selected.title}
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        {selected.summary}
                      </p>
                    </div>
                    <p className="rounded-xl bg-surface px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-navy">
                      {selected.body}
                    </p>
                    <dl className="grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-muted">Published</dt>
                        <dd className="mt-1 font-medium text-navy">
                          {formatDateTime(selected.publishAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted">Expires</dt>
                        <dd className="mt-1 font-medium text-navy">
                          {formatDateTime(selected.expiresAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted">From</dt>
                        <dd className="mt-1 font-medium text-navy">
                          {selected.authorName ?? "Workvale"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ) : null}
              </article>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
