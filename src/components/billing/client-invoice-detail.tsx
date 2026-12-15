"use client";

import { useState } from "react";
import { ClientInvoiceView } from "@/components/billing/client-invoice-view";
import {
  approveClientInvoice,
  issueClientInvoice,
  recordClientInvoicePayment,
  rejectClientInvoice,
  submitClientInvoice,
  voidClientInvoice,
  type ApiClientInvoice,
  type ApiClientInvoiceApprovalStep,
  type ApiClientInvoiceBillTo,
  type ApiClientInvoiceIssuer,
  type ApiClientInvoiceLine,
  type ApiClientInvoicePayment,
  type ApiClientInvoiceSignatory,
} from "@/lib/api";
import { toast } from "@/lib/toast";

export type InvoiceDetailBundle = {
  invoice: ApiClientInvoice;
  lines: ApiClientInvoiceLine[];
  payments: ApiClientInvoicePayment[];
  approvalSteps: ApiClientInvoiceApprovalStep[];
  issuer: ApiClientInvoiceIssuer;
  billTo: ApiClientInvoiceBillTo;
  signatory: ApiClientInvoiceSignatory | null;
};

function money(currency: string, value: number) {
  return `${currency} ${value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ClientInvoiceDetail({
  detail,
  onClose,
  onChanged,
}: {
  detail: InvoiceDetailBundle;
  onClose: () => void;
  onChanged: (next: InvoiceDetailBundle) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [voidReason, setVoidReason] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [payRef, setPayRef] = useState("");
  const { invoice } = detail;

  async function run(
    successLabel: string,
    failLabel: string,
    action: () => Promise<InvoiceDetailBundle>,
  ) {
    setBusy(true);
    try {
      const next = await action();
      onChanged(next);
      toast.success(successLabel);
    } catch (error) {
      toast.error(
        failLabel,
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center print:hidden">
        <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-navy">
                {invoice.invoiceNumber}
              </h3>
              <p className="mt-1 text-sm text-muted">
                {invoice.clientName || "Client"} ·{" "}
                <span className="capitalize">
                  {invoice.status.replaceAll("_", " ")}
                </span>
                {invoice.assignedTo ? ` · Assigned: ${invoice.assignedTo}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPrintOpen(true)}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                View / Print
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

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Meta
              label="Total"
              value={money(invoice.currency, invoice.totalAmount)}
            />
            <Meta
              label="Paid"
              value={money(invoice.currency, invoice.amountPaid)}
            />
            <Meta
              label="Balance"
              value={money(invoice.currency, invoice.balanceDue)}
            />
          </div>

          {(invoice.warnings?.length ?? 0) > 0 ? (
            <div className="mt-4 rounded-xl border border-[#ffe0b2] bg-[#fff8ee] px-4 py-3 text-sm text-warning">
              <p className="font-semibold">Warnings</p>
              <ul className="mt-1 list-disc pl-5">
                {invoice.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2">
            {invoice.status === "draft" ? (
              <ActionButton
                disabled={busy}
                onClick={() =>
                  void run("Invoice submitted", "Submit failed", () =>
                    submitClientInvoice(invoice.id),
                  )
                }
              >
                Submit for approval
              </ActionButton>
            ) : null}
            {invoice.status === "pending_approval" ? (
              <>
                <ActionButton
                  disabled={busy}
                  onClick={() =>
                    void run("Invoice approved", "Approve failed", () =>
                      approveClientInvoice(invoice.id),
                    )
                  }
                >
                  Approve
                </ActionButton>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={rejectNote}
                    onChange={(event) => setRejectNote(event.target.value)}
                    placeholder="Rejection note"
                    className={fieldClass()}
                  />
                  <ActionButton
                    disabled={busy || rejectNote.trim().length < 2}
                    tone="danger"
                    onClick={() =>
                      void run("Invoice rejected", "Reject failed", () =>
                        rejectClientInvoice(invoice.id, rejectNote.trim()),
                      )
                    }
                  >
                    Reject
                  </ActionButton>
                </div>
              </>
            ) : null}
            {invoice.status === "approved" ? (
              <ActionButton
                disabled={busy}
                onClick={() =>
                  void run("Invoice issued", "Issue failed", () =>
                    issueClientInvoice(invoice.id),
                  )
                }
              >
                Issue invoice
              </ActionButton>
            ) : null}
            {invoice.status !== "void" &&
            invoice.status !== "paid" &&
            invoice.amountPaid <= 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={voidReason}
                  onChange={(event) => setVoidReason(event.target.value)}
                  placeholder="Void reason"
                  className={fieldClass()}
                />
                <ActionButton
                  disabled={busy || voidReason.trim().length < 2}
                  tone="danger"
                  onClick={() =>
                    void run("Invoice voided", "Void failed", () =>
                      voidClientInvoice(invoice.id, voidReason.trim()),
                    )
                  }
                >
                  Void
                </ActionButton>
              </div>
            ) : null}
          </div>

          {invoice.status === "issued" ||
          invoice.status === "partially_paid" ||
          invoice.status === "overdue" ? (
            <div className="mt-5 rounded-xl border border-border bg-surface/50 p-4">
              <p className="text-sm font-semibold text-navy">Record payment</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <label className="block text-sm font-medium text-navy">
                  Amount
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={payAmount}
                    onChange={(event) => setPayAmount(event.target.value)}
                    className={fieldClass()}
                  />
                </label>
                <label className="block text-sm font-medium text-navy">
                  Paid on
                  <input
                    type="date"
                    value={payDate}
                    onChange={(event) => setPayDate(event.target.value)}
                    className={fieldClass()}
                  />
                </label>
                <label className="block text-sm font-medium text-navy">
                  Reference
                  <input
                    value={payRef}
                    onChange={(event) => setPayRef(event.target.value)}
                    className={fieldClass()}
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={busy || !(Number(payAmount) > 0)}
                onClick={() =>
                  void run("Payment recorded", "Payment failed", async () => {
                    const next = await recordClientInvoicePayment(invoice.id, {
                      amount: Number(payAmount),
                      paidAt: payDate,
                      reference: payRef.trim() || undefined,
                    });
                    setPayAmount("");
                    setPayRef("");
                    return next;
                  })
                }
                className="mt-3 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                Save payment
              </button>
            </div>
          ) : null}

          {detail.approvalSteps.length > 0 ? (
            <section className="mt-6">
              <h4 className="text-sm font-semibold text-navy">Approval steps</h4>
              <ul className="mt-2 space-y-2">
                {detail.approvalSteps.map((step) => (
                  <li
                    key={step.id}
                    className="rounded-xl border border-border px-3 py-2 text-sm"
                  >
                    <span className="font-semibold text-navy">{step.role}</span>
                    <span className="ml-2 capitalize text-muted">
                      {step.status}
                    </span>
                    {step.note ? (
                      <p className="mt-1 text-muted">{step.note}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {detail.payments.length > 0 ? (
            <section className="mt-6">
              <h4 className="text-sm font-semibold text-navy">Payments</h4>
              <ul className="mt-2 space-y-2">
                {detail.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-sm"
                  >
                    <span className="font-semibold text-navy">
                      {money(invoice.currency, payment.amount)}
                    </span>
                    <span className="text-muted">
                      {payment.paidAt}
                      {payment.reference ? ` · ${payment.reference}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="mt-6">
            <h4 className="text-sm font-semibold text-navy">Line items</h4>
            <div className="mt-2 overflow-x-auto rounded-xl border border-border">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Description</th>
                    <th className="px-3 py-2 font-semibold">Qty</th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {detail.lines.map((line) => (
                    <tr key={line.id} className="border-t border-border">
                      <td className="px-3 py-2 text-navy">{line.description}</td>
                      <td className="px-3 py-2 text-muted">{line.quantity}</td>
                      <td className="px-3 py-2 text-right font-semibold text-navy">
                        {money(invoice.currency, line.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      {printOpen ? (
        <ClientInvoiceView
          invoice={detail.invoice}
          lines={detail.lines}
          issuer={detail.issuer}
          billTo={detail.billTo}
          signatory={detail.signatory}
          onClose={() => setPrintOpen(false)}
        />
      ) : null}
    </>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border px-3 py-2">
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 font-semibold text-navy">{value}</p>
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  disabled,
  tone,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: "danger";
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60 ${
        tone === "danger"
          ? "border border-[#ffd0d0] bg-[#fff5f5] text-[#c62828]"
          : "border border-border bg-white text-navy hover:bg-surface"
      }`}
    >
      {children}
    </button>
  );
}

function fieldClass() {
  return "h-10 rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
}
