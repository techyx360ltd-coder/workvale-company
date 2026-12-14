"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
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

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Needs attention"
            value={stats.attention}
            hint={loading ? "Loading…" : "Overdue + due within 45 days"}
            hintTone={stats.attention > 0 ? "warning" : "success"}
          />
          <StatCard
            label="Overdue"
            value={stats.overdue}
            hint="Past renewal or end date"
            hintTone={stats.overdue > 0 ? "danger" : "muted"}
          />
          <StatCard
            label="Due soon"
            value={stats.dueSoon}
            hint="Within the next 45 days"
            hintTone={stats.dueSoon > 0 ? "warning" : "muted"}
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
        <div className="overflow-x-auto">
          <table className="min-w-[960px] w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
              <tr>
                <th className="px-5 py-3 font-medium">Contract</th>
                <th className="px-5 py-3 font-medium">Client</th>
                <th className="px-5 py-3 font-medium">Focus</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Timing</th>
                <th className="px-5 py-3 font-medium">Headcount</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const mapped = mapApiContract(row);
                return (
                  <tr key={row.id} className="border-t border-border align-top">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-navy">{row.title}</p>
                      <p className="mt-1 text-xs text-muted">{row.reference}</p>
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {row.clientName ?? "—"}
                    </td>
                    <td className="px-5 py-4 text-navy">
                      {row.reason === "renewal" ? "Renewal" : "Expiration"}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {formatFocusDate(row.focusDate)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          tone === "danger"
                            ? "bg-[#fdecee] text-danger"
                            : tone === "warning"
                              ? "bg-[#fff4e5] text-warning"
                              : "bg-surface text-muted"
                        }`}
                      >
                        {row.daysLabel}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-navy">
                      {mapped.deployedCount} / {mapped.employeeCount}
                    </td>
                    <td className="px-5 py-4">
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
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function StatCard({
  label,
  value,
  hint,
  hintTone = "muted",
}: {
  label: string;
  value: number;
  hint: string;
  hintTone?: "muted" | "success" | "warning" | "danger";
}) {
  const hintClass = {
    muted: "text-muted",
    success: "text-primary",
    warning: "text-warning",
    danger: "text-danger",
  }[hintTone];

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {value.toLocaleString()}
      </p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}
