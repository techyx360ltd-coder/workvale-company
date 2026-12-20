"use client";

import { useEffect, useState } from "react";
import {
  downloadCompanyReport,
  getCompanyReportsSummary,
  type ApiCompanyReportType,
  type ApiCompanyReportsSummary,
} from "@/lib/api";
import { toast } from "@/lib/toast";

const REPORT_CARDS: Array<{
  id: ApiCompanyReportType;
  title: string;
  description: string;
}> = [
  {
    id: "employees",
    title: "Employees Roster",
    description: "Complete employee directory with numbers, roles, categories, and status.",
  },
  {
    id: "clients",
    title: "Client Companies",
    description: "All client companies with industry, registration number, and status.",
  },
  {
    id: "billing",
    title: "Client Billing & Invoices",
    description: "Issued client invoices, totals, amounts collected, and due dates.",
  },
  {
    id: "payroll",
    title: "Payroll Periods",
    description: "Payroll run history with period dates, currencies, and lock status.",
  },
];

export function CompanyReportsPage() {
  const [summary, setSummary] = useState<ApiCompanyReportsSummary | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  useEffect(() => {
    void getCompanyReportsSummary()
      .then(setSummary)
      .catch(() => null);
  }, []);

  async function onExport(report: ApiCompanyReportType, format: "csv" | "pdf") {
    const key = `${report}:${format}`;
    setDownloadingKey(key);
    try {
      await downloadCompanyReport(report, format);
      toast.success("Report downloaded", `${report.toUpperCase()} (${format.toUpperCase()})`);
    } catch (error) {
      toast.error(
        "Export failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setDownloadingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy">Reports</h1>
        <p className="mt-1 text-sm text-muted">
          Live operational and financial exports for your company workspace.
        </p>
      </div>

      {summary ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-border bg-white p-5">
            <p className="text-xs font-semibold text-muted uppercase">Employees</p>
            <p className="mt-2 text-2xl font-bold text-navy">{summary.employees ?? "—"}</p>
          </div>
          <div className="rounded-2xl border border-border bg-white p-5">
            <p className="text-xs font-semibold text-muted uppercase">Clients</p>
            <p className="mt-2 text-2xl font-bold text-navy">{summary.clients ?? "—"}</p>
          </div>
          <div className="rounded-2xl border border-border bg-white p-5">
            <p className="text-xs font-semibold text-muted uppercase">Invoices</p>
            <p className="mt-2 text-2xl font-bold text-navy">{summary.invoicesCount ?? "—"}</p>
          </div>
          <div className="rounded-2xl border border-border bg-white p-5">
            <p className="text-xs font-semibold text-muted uppercase">Payroll Runs</p>
            <p className="mt-2 text-2xl font-bold text-navy">{summary.payrollPeriods ?? "—"}</p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {REPORT_CARDS.map((card) => (
          <div
            key={card.id}
            className="flex flex-col justify-between rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
          >
            <div>
              <h2 className="text-base font-bold text-navy">{card.title}</h2>
              <p className="mt-1 text-sm text-muted">{card.description}</p>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={downloadingKey !== null}
                onClick={() => void onExport(card.id, "csv")}
                className="rounded-xl border border-border bg-white px-4 py-2 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                {downloadingKey === `${card.id}:csv` ? "Preparing…" : "Export CSV"}
              </button>
              <button
                type="button"
                disabled={downloadingKey !== null}
                onClick={() => void onExport(card.id, "pdf")}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {downloadingKey === `${card.id}:pdf` ? "Preparing…" : "Export PDF"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
