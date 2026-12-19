"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DeploymentBars,
  EmploymentDonut,
} from "@/components/dashboard/charts";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import {
  getDashboardSummary,
  listClients,
  type ApiClient,
  type ApiDashboardSummary,
} from "@/lib/api";
import { organisationLabel } from "@/lib/company-session";
import { greetingForNow } from "@/lib/greeting";
import { formatCompactMoney, formatMoney } from "@/lib/money";
import { useLiveRefresh } from "@/lib/use-live-refresh";

type PillStatus =
  | "Completed"
  | "Pending"
  | "active"
  | "inactive"
  | "prospect";

function StatusPill({ status }: { status: PillStatus }) {
  const styles: Record<PillStatus, string> = {
    Completed: "bg-primary-soft text-primary",
    active: "bg-primary-soft text-primary",
    Pending: "bg-[#fff4e5] text-warning",
    inactive: "bg-surface text-muted",
    prospect: "bg-[#fff4e5] text-warning",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

/** "—" when the value is unknown or the role cannot read that module. */
function fmt(value: number | null | undefined) {
  return value == null ? "—" : value.toLocaleString();
}

function formatWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const day = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const time = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day} · ${time}`;
}

export function DashboardHome() {
  const router = useRouter();
  const { session, can, canAccessHref } = useCompanySession();
  const greeting = greetingForNow(
    organisationLabel(session?.organisation ?? null),
  );
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [summary, setSummary] = useState<ApiDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * `silent` re-fetches (socket / focus / poll) never flash the loading state
   * and keep the last good data if the request fails.
   */
  const load = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    const [summaryResult, clientsResult] = await Promise.allSettled([
      getDashboardSummary(),
      listClients(),
    ]);

    if (summaryResult.status === "fulfilled") {
      setSummary(summaryResult.value);
      setError(null);
    } else if (!silent) {
      setSummary(null);
      setError(
        summaryResult.reason instanceof Error
          ? summaryResult.reason.message
          : "Unable to load dashboard.",
      );
    }
    if (clientsResult.status === "fulfilled") {
      setClients(clientsResult.value);
    } else if (!silent) {
      setClients([]);
    }
    if (!silent) setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useLiveRefresh(() => load({ silent: true }), {
    event: "dashboard.invalidated",
  });

  const finance = summary?.finance ?? null;
  const financeCurrency = finance?.currency || "NGN";

  const kpis = useMemo(() => {
    const workforce = summary?.workforce ?? null;
    const recruitment = summary?.recruitment ?? null;
    const pendingLeave = summary?.leave?.pending ?? null;
    const dash = loading ? "…" : "—";
    const show = (value: number | null | undefined) =>
      loading ? dash : fmt(value);
    const showMoney = (value: number | null | undefined) => {
      if (loading) return dash;
      if (value == null) return "—";
      return formatCompactMoney(value, financeCurrency);
    };
    const showMoneyTitle = (value: number | null | undefined) =>
      loading || value == null ? undefined : formatMoney(value, financeCurrency);

    return [
      {
        label: "Total Employees",
        value: show(workforce?.total),
        hint: "Active employees in your workspace",
        tone: "muted" as const,
      },
      {
        label: "Deployed Employees",
        value: show(workforce?.deployed),
        hint: "Currently assigned to clients",
        tone: "success" as const,
      },
      {
        label: "Client Companies",
        value: show(summary?.clients?.active),
        hint: summary?.clients
          ? `${summary.clients.total} total on record`
          : "Active business clients",
        tone: "muted" as const,
      },
      {
        label: "Undeployed Employees",
        value: show(workforce?.undeployed),
        hint: "Outsourced staff available for deployment",
        tone: (workforce?.undeployed ?? 0) > 0 ? ("warning" as const) : ("muted" as const),
      },
      {
        label: "Pending Leave Requests",
        value: show(pendingLeave),
        hint: "Awaiting review",
        tone: (pendingLeave ?? 0) > 0 ? ("warning" as const) : ("success" as const),
      },
      {
        label: "Open Vacancies",
        value: show(recruitment?.openVacancies),
        hint: "Currently recruiting",
        tone: "muted" as const,
      },
      {
        label: "Unpaid Payroll",
        value: showMoney(finance?.payrollUnpaid),
        title: showMoneyTitle(finance?.payrollUnpaid),
        hint:
          finance?.payrollUnpaidRecords != null
            ? `${finance.payrollUnpaidRecords} record${finance.payrollUnpaidRecords === 1 ? "" : "s"} due`
            : "Approved / locked periods still unpaid",
        tone:
          (finance?.payrollUnpaid ?? 0) > 0
            ? ("warning" as const)
            : ("muted" as const),
      },
      {
        label: "Outstanding Invoices",
        value: showMoney(finance?.outstandingReceivables),
        title: showMoneyTitle(finance?.outstandingReceivables),
        hint:
          finance?.openInvoiceCount != null
            ? `${finance.openInvoiceCount} open invoice${finance.openInvoiceCount === 1 ? "" : "s"}`
            : "Open issued / overdue balance",
        tone:
          (finance?.outstandingReceivables ?? 0) > 0
            ? ("warning" as const)
            : ("muted" as const),
      },
    ];
  }, [summary, loading, finance, financeCurrency]);

  const employmentMix = useMemo(
    () => [
      { name: "Outsourced", value: summary?.workforce?.outsourced ?? 0, color: "#08bb1e" },
      { name: "Internal", value: summary?.workforce?.internal ?? 0, color: "#051c3d" },
    ],
    [summary],
  );

  const deploymentBars = useMemo(
    () => [
      { name: "Deployed", value: summary?.workforce?.deployed ?? 0, color: "#08bb1e" },
      { name: "Undeployed", value: summary?.workforce?.undeployed ?? 0, color: "#ff9500" },
      { name: "On leave today", value: summary?.workforce?.onLeave ?? 0, color: "#59697f" },
    ],
    [summary],
  );

  const attendance = summary?.attendance ?? null;
  const recruitment = summary?.recruitment ?? null;
  const attention = summary?.attention ?? [];
  const activity = summary?.activity ?? [];

  const placeholder = loading ? "…" : "—";
  const attendanceCards = [
    { label: "Present Today", value: attendance ? fmt(attendance.present) : placeholder },
    { label: "Absent Today", value: attendance ? fmt(attendance.absent) : placeholder },
    { label: "Late Arrivals", value: attendance ? fmt(attendance.late) : placeholder },
    {
      label: "Attendance Not Submitted",
      value: attendance ? fmt(attendance.notSubmitted) : placeholder,
    },
  ];

  const recruitmentCards = [
    { label: "Open Vacancies", value: recruitment ? fmt(recruitment.openVacancies) : placeholder },
    { label: "Total Applicants", value: recruitment ? fmt(recruitment.totalApplicants) : placeholder },
    { label: "Shortlisted (Screening)", value: recruitment ? fmt(recruitment.shortlisted) : placeholder },
    { label: "In Interview", value: recruitment ? fmt(recruitment.interviews) : placeholder },
    { label: "Offers & Hires", value: recruitment ? fmt(recruitment.selected) : placeholder },
  ];

  return (
    <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Dashboard
          </h1>
          <p className="mt-2 text-base font-semibold text-navy">{greeting}</p>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Here&apos;s an overview of your workforce, client operations and
            business performance.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {can("employees.create") && canAccessHref("/employees") ? (
            <button
              type="button"
              onClick={() => router.push("/employees/new")}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Add Employee
            </button>
          ) : null}
          {can("clients.create") && canAccessHref("/clients") ? (
            <button
              type="button"
              onClick={() => router.push("/clients/new")}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Add Client Company
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-[#f6c9cf] bg-[#fdecee] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-danger">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="self-start rounded-xl border border-danger/30 bg-white px-3 py-1.5 text-sm font-semibold text-danger hover:bg-white/70 sm:self-auto"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* A. KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <article
            key={kpi.label}
            className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
          >
            <p className="text-sm text-muted">{kpi.label}</p>
            <p
              className="mt-1 text-3xl font-bold tracking-tight text-navy"
              title={"title" in kpi ? kpi.title : undefined}
            >
              {kpi.value}
            </p>
            <p
              className={`mt-2 text-xs font-medium ${
                kpi.tone === "success"
                  ? "text-primary"
                  : kpi.tone === "warning"
                    ? "text-warning"
                    : "text-muted"
              }`}
            >
              {kpi.hint}
            </p>
          </article>
        ))}
      </div>
      <p className="text-xs text-muted">
        &ldquo;—&rdquo; means your role cannot view that module, or the module
        is not live yet (Payroll and Client Invoicing).
      </p>

      {/* B. Workforce overview */}
      <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
        <div className="max-w-3xl">
          <h2 className="text-base font-semibold text-navy">Workforce Overview</h2>
          <p className="mt-1 text-sm text-muted">
            Monitor your employee distribution and deployment status.
          </p>
        </div>

        {summary && !summary.workforce ? (
          <p className="mt-6 text-sm text-muted">
            Your role does not have access to employee data.
          </p>
        ) : (
          <div className="mt-6 grid gap-8 lg:grid-cols-2">
            <div>
              <p className="mb-4 text-sm font-semibold text-navy">
                Employment classification
              </p>
              <EmploymentDonut data={employmentMix} />
            </div>
            <div>
              <p className="mb-4 text-sm font-semibold text-navy">
                Deployment status
              </p>
              <DeploymentBars data={deploymentBars} />
            </div>
          </div>
        )}
      </section>

      {/* C. Client companies */}
      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-navy">Client Companies</h2>
            <p className="mt-1 text-sm text-muted">
              Get a quick view of the businesses you currently serve.
            </p>
          </div>
          <Link
            href="/clients"
            className="text-sm font-semibold text-primary hover:underline"
          >
            View All Clients
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
              <tr>
                <th className="px-5 py-3 font-medium">Client Company</th>
                <th className="px-5 py-3 font-medium">Industry</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-8 text-center text-sm text-muted"
                  >
                    {loading
                      ? "Loading client companies…"
                      : "No client companies yet. Add one to see it here."}
                  </td>
                </tr>
              ) : (
                clients.slice(0, 8).map((client) => (
                  <tr key={client.id} className="border-t border-border">
                    <td className="px-5 py-4 font-semibold text-navy">
                      {client.name}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {client.industry ?? "—"}
                    </td>
                    <td className="px-5 py-4">
                      <StatusPill status={client.status} />
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        href={`/clients/${client.id}`}
                        className="text-sm font-semibold text-primary hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* D. Attendance */}
        <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-navy">
                Attendance Summary
              </h2>
              <p className="mt-1 text-sm text-muted">
                Today&apos;s attendance across your client locations.
              </p>
            </div>
            <Link
              href="/attendance"
              className="shrink-0 text-sm font-semibold text-primary hover:underline"
            >
              View Attendance
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            {attendanceCards.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-border bg-surface px-4 py-3"
              >
                <p className="text-xs font-medium text-muted">{item.label}</p>
                <p className="mt-1 text-xl font-bold text-navy">{item.value}</p>
              </div>
            ))}
          </div>
        </section>

        {/* F. Recruitment */}
        <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-navy">
                Recruitment & Hiring
              </h2>
              <p className="mt-1 text-sm text-muted">
                Track your ongoing recruitment activities and candidate pipeline.
              </p>
            </div>
            <Link
              href="/job-vacancies"
              className="shrink-0 text-sm font-semibold text-primary hover:underline"
            >
              View Recruitment
            </Link>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {recruitmentCards.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-border bg-surface px-4 py-3"
              >
                <p className="text-xs font-medium text-muted">{item.label}</p>
                <p className="mt-1 text-xl font-bold text-navy">{item.value}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* E. Financial snapshot */}
      <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl">
            <h2 className="text-base font-semibold text-navy">
              Financial Snapshot
            </h2>
            <p className="mt-1 text-sm text-muted">
              Receivables, payables, and payroll due from your live finance
              modules.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm font-semibold">
            <Link
              href="/payments-receivables"
              className="text-primary hover:underline"
            >
              Payments & Receivables
            </Link>
            <Link
              href="/client-invoicing"
              className="text-primary hover:underline"
            >
              Invoicing
            </Link>
            <Link href="/expenses" className="text-primary hover:underline">
              Expenses
            </Link>
          </div>
        </div>

        {loading ? (
          <p className="mt-5 text-sm text-muted">Loading finance…</p>
        ) : finance == null ? (
          <div className="mt-5 rounded-xl border border-dashed border-border bg-surface px-5 py-8 text-center">
            <p className="text-sm font-semibold text-navy">
              Finance modules are not available for your role
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">
              Ask an organisation owner to grant billing, expenses, or payroll
              access if you need these numbers.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FinanceCard
              label="Outstanding receivables"
              value={moneyOrDash(
                finance.outstandingReceivables,
                financeCurrency,
              )}
              hint={
                finance.openInvoiceCount != null
                  ? `${finance.openInvoiceCount} open invoice${finance.openInvoiceCount === 1 ? "" : "s"}`
                  : "Issued / overdue balances"
              }
              href="/payments-receivables"
              tone={
                (finance.outstandingReceivables ?? 0) > 0 ? "warning" : "muted"
              }
            />
            <FinanceCard
              label="Overdue"
              value={moneyOrDash(finance.overdueReceivables, financeCurrency)}
              hint={
                finance.overdueInvoiceCount != null
                  ? `${finance.overdueInvoiceCount} past due`
                  : "Past due client invoices"
              }
              href="/payments-receivables"
              tone={
                (finance.overdueReceivables ?? 0) > 0 ? "danger" : "muted"
              }
            />
            <FinanceCard
              label="Collected this month"
              value={moneyOrDash(finance.collectedThisMonth, financeCurrency)}
              hint="Payments recorded this month"
              href="/payments-receivables"
              tone="success"
            />
            <FinanceCard
              label="Expenses awaiting payment"
              value={moneyOrDash(
                finance.expensesAwaitingPayment,
                financeCurrency,
              )}
              hint={
                finance.expensesAwaitingPaymentCount != null
                  ? `${finance.expensesAwaitingPaymentCount} approved claim${finance.expensesAwaitingPaymentCount === 1 ? "" : "s"}`
                  : "Approved reimbursements & company spend"
              }
              href="/payments-receivables"
              tone={
                (finance.expensesAwaitingPayment ?? 0) > 0
                  ? "warning"
                  : "muted"
              }
            />
            <FinanceCard
              label="Expenses pending approval"
              value={
                finance.expensesPendingApproval == null
                  ? "—"
                  : fmt(finance.expensesPendingApproval)
              }
              hint="Claims in the approval chain"
              href="/expenses"
              tone={
                (finance.expensesPendingApproval ?? 0) > 0
                  ? "warning"
                  : "muted"
              }
            />
            <FinanceCard
              label="Unpaid payroll"
              value={moneyOrDash(finance.payrollUnpaid, financeCurrency)}
              hint={
                finance.payrollUnpaidRecords != null
                  ? `${finance.payrollUnpaidRecords} record${finance.payrollUnpaidRecords === 1 ? "" : "s"}`
                  : "Approved / locked periods"
              }
              href="/payroll"
              tone={(finance.payrollUnpaid ?? 0) > 0 ? "warning" : "muted"}
            />
          </div>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-2 xl:items-stretch">
        {/* G. Requires attention */}
        <section className="flex h-full flex-col rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
          <h2 className="text-base font-semibold text-navy">
            Requires Your Attention
          </h2>
          <p className="mt-1 text-sm text-muted">
            Activities that need management or HR intervention.
          </p>
          {attention.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-border bg-surface px-4 py-6 text-center text-sm text-muted">
              {loading ? "Checking for items…" : "Nothing needs your attention right now."}
            </p>
          ) : (
            <ul className="mt-5 space-y-2">
              {attention.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 transition hover:bg-surface"
                  >
                    <span className="text-sm font-medium text-navy">
                      {item.text}
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-primary">
                      Open
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* H. Recent activities */}
        <section className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-semibold text-navy">
              Recent Activities
            </h2>
            <p className="mt-1 text-sm text-muted">
              Latest changes across the modules you can access.
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-x-auto">
            <table className="min-w-[640px] w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-5 py-3 font-medium">Activity</th>
                  <th className="px-5 py-3 font-medium">Related To</th>
                  <th className="px-5 py-3 font-medium">Date & Time</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {activity.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-8 text-center text-sm text-muted"
                    >
                      {loading ? "Loading activity…" : "No recent activity yet."}
                    </td>
                  </tr>
                ) : (
                  activity.map((item) => (
                    <tr key={item.id} className="border-t border-border">
                      <td className="px-5 py-4 font-semibold text-navy">
                        <Link href={item.href} className="hover:underline">
                          {item.activity}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-muted">{item.subject || "—"}</td>
                      <td className="px-5 py-4 text-muted">
                        {formatWhen(item.occurredAt)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusPill status={item.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

function moneyOrDash(value: number | null | undefined, currency: string) {
  if (value == null) return "—";
  return formatMoney(value, currency);
}

function FinanceCard({
  label,
  value,
  hint,
  href,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  href: string;
  tone: "success" | "warning" | "danger" | "muted";
}) {
  const hintClass =
    tone === "success"
      ? "text-primary"
      : tone === "warning"
        ? "text-warning"
        : tone === "danger"
          ? "text-danger"
          : "text-muted";

  return (
    <Link
      href={href}
      className="rounded-xl border border-border bg-surface px-4 py-3 transition hover:border-primary/30 hover:bg-white"
    >
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-xl font-bold text-navy">{value}</p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </Link>
  );
}
