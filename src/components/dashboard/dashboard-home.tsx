"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  DeploymentBars,
  EmploymentDonut,
  RevenueExpenseChart,
} from "@/components/dashboard/charts";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import {
  getLeaveSummary,
  listClients,
  type ApiClient,
} from "@/lib/api";
import { organisationLabel } from "@/lib/company-session";
import {
  demoAttendance,
  demoAttentionItems,
  demoDeploymentBars,
  demoEmploymentMix,
  demoFinance,
  demoRecentActivities,
  demoRecruitment,
  greetingForNow,
} from "@/lib/demo-company-dashboard";

function StatusPill({
  status,
}: {
  status: "Active" | "Expiring soon" | "Completed" | "Pending" | "active" | "inactive" | "prospect";
}) {
  const styles: Record<string, string> = {
    Active: "bg-primary-soft text-primary",
    active: "bg-primary-soft text-primary",
    "Expiring soon": "bg-[#fff4e5] text-warning",
    Completed: "bg-primary-soft text-primary",
    Pending: "bg-[#fff4e5] text-warning",
    inactive: "bg-surface text-muted",
    prospect: "bg-[#fff4e5] text-warning",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] ?? "bg-surface text-muted"}`}
    >
      {status}
    </span>
  );
}

export function DashboardHome() {
  const router = useRouter();
  const { session } = useCompanySession();
  const greeting = greetingForNow(
    organisationLabel(session?.organisation ?? null),
  );
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [pendingLeave, setPendingLeave] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadLive() {
      try {
        const [clientRows, leave] = await Promise.all([
          listClients(),
          getLeaveSummary().catch(() => null),
        ]);
        if (cancelled) return;
        setClients(clientRows);
        if (leave) setPendingLeave(leave.pending);
      } catch {
        if (!cancelled) setClients([]);
      }
    }
    void loadLive();
    return () => {
      cancelled = true;
    };
  }, []);

  const kpis = useMemo(() => {
    const employees = session?.organisation?.employeesManaged;
    return [
      {
        label: "Total Employees",
        value: employees != null ? String(employees) : "—",
        hint: "From your organisation record",
        tone: "muted" as const,
      },
      {
        label: "Deployed Employees",
        value: "—",
        hint: "Connects when deployments are live on this page",
        tone: "muted" as const,
      },
      {
        label: "Client Companies",
        value: String(clients.length),
        hint: "Companies in your workspace",
        tone: "muted" as const,
      },
      {
        label: "Undeployed Employees",
        value: "—",
        hint: "Connects when deployments are live on this page",
        tone: "muted" as const,
      },
      {
        label: "Pending Leave Requests",
        value: pendingLeave != null ? String(pendingLeave) : "—",
        hint: "Awaiting review",
        tone: (pendingLeave ?? 0) > 0 ? ("warning" as const) : ("success" as const),
      },
      {
        label: "Open Vacancies",
        value: "—",
        hint: "Recruitment not connected yet",
        tone: "muted" as const,
      },
      {
        label: "Pending Payroll",
        value: "—",
        hint: "Payroll not connected yet",
        tone: "muted" as const,
      },
      {
        label: "Outstanding Invoices",
        value: "—",
        hint: "Client invoicing not connected yet",
        tone: "muted" as const,
      },
    ];
  }, [session, clients.length, pendingLeave]);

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
          <button
            type="button"
            onClick={() => router.push("/employees/new")}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Add Employee
          </button>
          <button
            type="button"
            onClick={() => router.push("/clients")}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Add Client Company
          </button>
        </div>
      </div>

      {/* A. KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <article
            key={kpi.label}
            className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
          >
            <p className="text-sm text-muted">{kpi.label}</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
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
        Employee, client, and leave counts come from your workspace. Other
        cards stay empty until those modules are connected.
      </p>

      {/* B. Workforce overview */}
      <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-6">
        <div className="max-w-3xl">
          <h2 className="text-base font-semibold text-navy">Workforce Overview</h2>
          <p className="mt-1 text-sm text-muted">
            Monitor your employee distribution and deployment status.
          </p>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div>
            <p className="mb-4 text-sm font-semibold text-navy">
              Employment classification
            </p>
            <EmploymentDonut data={demoEmploymentMix} />
          </div>
          <div>
            <p className="mb-4 text-sm font-semibold text-navy">
              Deployment status
            </p>
            <DeploymentBars data={demoDeploymentBars} />
          </div>
        </div>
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
                    No client companies yet. Add one to see it here.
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
                        href="/clients"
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
                Monitor workforce attendance across your client locations.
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
            {[
              { label: "Present Today", value: demoAttendance.present },
              { label: "Absent Today", value: demoAttendance.absent },
              { label: "Late Arrivals", value: demoAttendance.late },
              {
                label: "Attendance Not Submitted",
                value: demoAttendance.notSubmitted,
              },
            ].map((item) => (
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
            {demoRecruitment.map((item) => (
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
        <div className="max-w-3xl">
          <h2 className="text-base font-semibold text-navy">Financial Snapshot</h2>
          <p className="mt-1 text-sm text-muted">
            Track your business revenue, payroll expenses and outstanding client
            payments.
          </p>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Revenue", value: demoFinance.revenue },
            { label: "Payroll Expenses", value: demoFinance.payrollExpenses },
            {
              label: "Operating Expenses",
              value: demoFinance.operatingExpenses,
            },
            {
              label: "Outstanding Receivables",
              value: demoFinance.outstandingReceivables,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-border bg-surface px-4 py-3"
            >
              <p className="text-xs font-medium text-muted">{item.label}</p>
              <p className="mt-1 text-xl font-bold text-navy">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-6">
          <p className="mb-3 text-sm font-semibold text-navy">
            Monthly revenue vs expenses
          </p>
          <RevenueExpenseChart data={demoFinance.monthly} />
        </div>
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
          <ul className="mt-5 space-y-2">
            {demoAttentionItems.map((item) => (
              <li key={item.href + item.text}>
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
        </section>

        {/* H. Recent activities */}
        <section className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-semibold text-navy">
              Recent Activities
            </h2>
            <p className="mt-1 text-sm text-muted">
              Stay updated on recent activities across your company workspace.
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-x-auto">
            <table className="min-w-[640px] w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-5 py-3 font-medium">Activity</th>
                  <th className="px-5 py-3 font-medium">Performed By</th>
                  <th className="px-5 py-3 font-medium">Date & Time</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {demoRecentActivities.map((item) => (
                  <tr key={item.activity} className="border-t border-border">
                    <td className="px-5 py-4 font-semibold text-navy">
                      {item.activity}
                    </td>
                    <td className="px-5 py-4 text-muted">{item.performedBy}</td>
                    <td className="px-5 py-4 text-muted">{item.dateTime}</td>
                    <td className="px-5 py-4">
                      <StatusPill status={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
