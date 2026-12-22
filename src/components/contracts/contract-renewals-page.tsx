"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { DataTable } from "@/components/ui/data-table";
import { Pill } from "@/components/ui/pill";
import { StatCard } from "@/components/ui/stat-card";
import {
  listContractRenewals,
  notifyContractRenewals,
  updateContract,
  type ApiContractRenewal,
} from "@/lib/api";
import { mapApiContract } from "@/lib/demo-contracts-deployments";
import { toast } from "@/lib/toast";

function addYearsIso(iso: string, years: number) {
  const date = new Date(`${iso}T00:00:00`);
  date.setFullYear(date.getFullYear() + years);
  return date.toISOString().slice(0, 10);
}

function formatFocusDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function ContractRenewalsPage() {
  const { openSidebar } = useDashboardShell();
  const [overdue, setOverdue] = useState<ApiContractRenewal[]>([]);
  const [dueSoon, setDueSoon] = useState<ApiContractRenewal[]>([]);
  const [upcoming, setUpcoming] = useState<ApiContractRenewal[]>([]);
  const [stats, setStats] = useState({
    overdue: 0,
    dueSoon: 0,
    upcoming: 0,
    attention: 0,
  });
  const [loading, setLoading] = useState(true);
  const [notifying, setNotifying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const board = await listContractRenewals();
      setOverdue(board.overdue);
      setDueSoon(board.dueSoon);
      setUpcoming(board.upcoming);
      setStats(board.stats);
    } catch (error) {
      toast.error(
        "Unable to load renewals",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function sendNotifications() {
    setNotifying(true);
    try {
      const result = await notifyContractRenewals();
      toast.success(
        "Renewal notifications sent",
        result.notified === 0
          ? "No new alerts — recent notices already exist."
          : `${result.notified} new alert${result.notified === 1 ? "" : "s"} created.`,
      );
    } catch (error) {
      toast.error(
        "Could not notify",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setNotifying(false);
    }
  }

  async function renewContract(row: ApiContractRenewal) {
    const base = row.focusDate || row.endDate || new Date().toISOString().slice(0, 10);
    const nextEnd = addYearsIso(base, 1);
    const renewalDate = (() => {
      const date = new Date(`${nextEnd}T00:00:00`);
      date.setMonth(date.getMonth() - 3);
      return date.toISOString().slice(0, 10);
    })();
    try {
      await updateContract(row.id, {
        status: "active",
        endDate: nextEnd,
        renewalDate,
      });
      toast.success("Contract renewed", `${row.reference} extended to ${nextEnd}`);
      await load();
    } catch (error) {
      toast.error(
        "Could not renew",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Contract Renewals"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Contract Renewals
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Track renewals and expirations for active outsourcing agreements,
              then alert your team when action is due.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href="/contracts-deployments"
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              All contracts
            </Link>
            <button
              type="button"
              disabled={notifying || stats.attention === 0}
              onClick={() => void sendNotifications()}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {notifying ? "Sending…" : "Notify team"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatCard
            label="Needs attention"
            value={stats.attention}
            hint={loading ? "Loading…" : "Overdue + due within 45 days"}
            tone={stats.attention > 0 ? "warning" : "success"}
          />
          <StatCard
            label="Overdue"
            value={stats.overdue}
            hint="Past renewal or end date"
            tone={stats.overdue > 0 ? "danger" : "muted"}
          />
          <StatCard
            label="Due soon"
            value={stats.dueSoon}
            hint="Within the next 45 days"
            tone={stats.dueSoon > 0 ? "warning" : "muted"}
          />
          <StatCard
            label="Upcoming"
            value={stats.upcoming}
            hint="46–90 days ahead"
          />
        </div>

        <RenewalSection
          title="Overdue"
          description="These agreements need immediate renewal or status update."
          empty="No overdue renewals or expirations."
          rows={overdue}
          loading={loading}
          onRenew={(row) => void renewContract(row)}
          tone="danger"
        />
        <RenewalSection
          title="Due soon"
          description="Renewal or end dates within the next 45 days."
          empty="Nothing due in the next 45 days."
          rows={dueSoon}
          loading={loading}
          onRenew={(row) => void renewContract(row)}
          tone="warning"
        />
        <RenewalSection
          title="Upcoming"
          description="Coming up in 46–90 days — plan ahead."
          empty="No renewals scheduled in the next 90 days beyond the due-soon window."
          rows={upcoming}
          loading={loading}
          onRenew={(row) => void renewContract(row)}
          tone="muted"
        />
      </div>
    </>
  );
}

function RenewalSection({
  title,
  description,
  empty,
  rows,
  loading,
  onRenew,
  tone,
}: {
  title: string;
  description: string;
  empty: string;
  rows: ApiContractRenewal[];
  loading: boolean;
  onRenew: (row: ApiContractRenewal) => void;
  tone: "danger" | "warning" | "muted";
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-base font-semibold text-navy">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      {loading && rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">{empty}</p>
      ) : (
        <DataTable
          caption={title}
          rows={rows}
          rowKey={(row) => row.id}
          tableClassName="min-w-[960px] whitespace-nowrap"
          columns={[
            {
              id: "contract",
              header: "Contract",
              cell: (row) => (
                <>
                  <p className="font-semibold text-navy">{row.title}</p>
                  <p className="mt-1 text-xs text-muted">{row.reference}</p>
                </>
              ),
            },
            {
              id: "client",
              header: "Client",
              className: "text-muted",
              cell: (row) => row.clientName ?? "—",
            },
            {
              id: "focus",
              header: "Focus",
              className: "text-navy",
              cell: (row) =>
                row.reason === "renewal" ? "Renewal" : "Expiration",
            },
            {
              id: "date",
              header: "Date",
              className: "text-muted",
              cell: (row) => formatFocusDate(row.focusDate),
            },
            {
              id: "timing",
              header: "Timing",
              cell: (row) => <Pill tone={tone}>{row.daysLabel}</Pill>,
            },
            {
              id: "headcount",
              header: "Headcount",
              className: "text-navy",
              cell: (row) => {
                const mapped = mapApiContract(row);
                return `${mapped.deployedCount} / ${mapped.employeeCount}`;
              },
            },
            {
              id: "actions",
              header: "Actions",
              cell: (row) => (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onRenew(row)}
                    className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface"
                  >
                    Renew +1 year
                  </button>
                  <Link
                    href={`/clients/${row.clientId}`}
                    className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface"
                  >
                    View client
                  </Link>
                </div>
              ),
            },
          ]}
        />
      )}
    </section>
  );
}