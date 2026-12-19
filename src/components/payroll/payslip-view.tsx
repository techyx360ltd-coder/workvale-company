"use client";

import { useState } from "react";
import {
  downloadPayrollPayslipPdf,
  type ApiPayrollPayslip,
} from "@/lib/api";
import { formatAmount, formatMoney } from "@/lib/money";
import { toast } from "@/lib/toast";
import { printDocument, usePrintDocument } from "@/lib/use-print-document";

export function PayslipView({
  payslip,
  onClose,
}: {
  payslip: ApiPayrollPayslip;
  onClose: () => void;
}) {
  usePrintDocument();
  const [downloading, setDownloading] = useState(false);
  const snap = payslip.snapshot;

  async function onDownloadPdf() {
    setDownloading(true);
    try {
      await downloadPayrollPayslipPdf(
        payslip.id,
        `Payslip-${payslip.number}.pdf`,
      );
    } catch (error) {
      toast.error(
        "Download failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setDownloading(false);
    }
  }

  if (!snap) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 p-4">
        <div className="rounded-2xl bg-white p-6">
          <p className="text-sm text-muted">Payslip snapshot missing.</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 rounded-xl border border-border px-4 py-2 text-sm font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const earnings = snap.lines.filter((line) => line.kind === "earning");
  const deductions = snap.lines.filter((line) => line.kind === "deduction");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center print:static print:bg-white print:p-0">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl print:max-h-none print:max-w-none print:rounded-none print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
          <div>
            <h3 className="text-lg font-bold text-navy">Payslip</h3>
            <p className="text-sm text-muted">{payslip.number}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={downloading}
              onClick={() => void onDownloadPdf()}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
            >
              {downloading ? "Preparing…" : "Download PDF"}
            </button>
            <button
              type="button"
              onClick={() => printDocument()}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Close
            </button>
          </div>
        </div>

        <article
          data-print-root
          className="mt-4 border border-border print:border-0"
        >
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-4">
            <div className="flex items-start gap-3">
              {snap.company.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={snap.company.logoUrl}
                  alt=""
                  className="h-12 w-12 rounded-lg object-contain"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-navy text-sm font-bold text-white">
                  {(snap.company.tradingName || snap.company.name)
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-base font-bold text-navy">
                  {snap.company.tradingName || snap.company.name}
                </p>
                {snap.company.tradingName ? (
                  <p className="text-xs text-muted">{snap.company.name}</p>
                ) : null}
              </div>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold text-navy">{snap.period.name}</p>
              <p className="text-muted">
                {snap.period.startDate} → {snap.period.endDate}
              </p>
              <p className="mt-1 text-xs text-muted">{payslip.number}</p>
            </div>
          </header>

          <div className="grid gap-3 border-b border-border px-5 py-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Employee
              </p>
              <p className="mt-1 font-semibold text-navy">
                {snap.employee.name}
              </p>
              <p className="text-sm text-muted">
                {snap.employee.employeeNumber}
                {snap.employee.jobTitle ? ` · ${snap.employee.jobTitle}` : ""}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Net pay
              </p>
              <p className="mt-1 text-2xl font-bold text-navy">
                {formatMoney(snap.totals.net, snap.period.currency)}
              </p>
              <p className="text-xs capitalize text-muted">
                Payment: {snap.paymentStatus}
                {snap.payType ? ` · ${snap.payType}` : ""}
              </p>
            </div>
          </div>

          <div className="grid gap-6 px-5 py-4 sm:grid-cols-2">
            <LineBlock title="Earnings" lines={earnings} />
            <LineBlock title="Deductions" lines={deductions} />
          </div>

          <footer className="grid gap-2 border-t border-border bg-surface px-5 py-4 sm:grid-cols-3">
            <Total label="Gross" value={snap.totals.gross} currency={snap.period.currency} />
            <Total
              label="Deductions"
              value={snap.totals.deductions}
              currency={snap.period.currency}
            />
            <Total
              label="Net"
              value={snap.totals.net}
              currency={snap.period.currency}
              emphasize
            />
          </footer>
        </article>
      </div>
    </div>
  );
}

function LineBlock({
  title,
  lines,
}: {
  title: string;
  lines: Array<{ name: string; amount: number; code: string }>;
}) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">
        {title}
      </p>
      {lines.length === 0 ? (
        <p className="mt-2 text-sm text-muted">None</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {lines.map((line, index) => (
            <li
              key={`${line.code}-${index}`}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="text-navy">{line.name}</span>
              <span className="font-semibold text-navy">
                {formatAmount(line.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Total({
  label,
  value,
  currency,
  emphasize,
}: {
  label: string;
  value: number;
  currency: string;
  emphasize?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p
        className={`font-semibold ${emphasize ? "text-lg text-primary" : "text-navy"}`}
      >
        {formatMoney(value, currency)}
      </p>
    </div>
  );
}
