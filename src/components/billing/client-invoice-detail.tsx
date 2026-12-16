"use client";

import { useEffect, useState } from "react";
import { ClientInvoiceView } from "@/components/billing/client-invoice-view";
import {
  approveClientInvoice,
  downloadClientInvoicePdf,
  issueClientInvoice,
  recordClientInvoicePayment,
  rejectClientInvoice,
  sendClientInvoice,
  submitClientInvoice,
  updateClientInvoiceDraft,
  voidClientInvoice,
  type ApiClientInvoice,
  type ApiClientInvoiceApprovalStep,
  type ApiClientInvoiceBillTo,
  type ApiClientInvoiceIssuer,
  type ApiClientInvoiceLine,
  type ApiClientInvoicePayment,
  type ApiClientInvoiceSignatory,
} from "@/lib/api";
import {
  formatAmountInput,
  formatMoney,
  parseAmount,
  toApiAmountNumber,
} from "@/lib/money";
import { toast } from "@/lib/toast";

type DraftLine = {
  key: string;
  description: string;
  quantity: string;
  unitAmount: string;
};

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
  return formatMoney(value, currency);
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
  const [notes, setNotes] = useState(detail.invoice.notes ?? "");
  const [dueDate, setDueDate] = useState(detail.invoice.dueDate ?? "");
  const [draftLines, setDraftLines] = useState<DraftLine[]>([]);
  const { invoice } = detail;
  const canEditDraft = invoice.status === "draft";

  useEffect(() => {
    setNotes(detail.invoice.notes ?? "");
    setDueDate(detail.invoice.dueDate ?? "");
    setDraftLines(
      detail.lines
        .filter((line) => line.kind !== "tax")
        .map((line, index) => ({
          key: line.id || `line-${index}`,
          description: line.description,
          quantity: String(line.quantity),
          unitAmount: formatAmountInput(String(line.unitAmount)),
        })),
    );
  }, [detail]);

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

  async function saveDraft() {
    if (draftLines.length === 0) {
      toast.error("Lines required", "Add at least one invoice line.");
      return;
    }
    const lines = draftLines.map((line) => {
      const quantity = parseAmount(line.quantity) ?? 0;
      const unitAmount = toApiAmountNumber(line.unitAmount) ?? 0;
      return {
        description: line.description.trim(),
        quantity,
        unitAmount,
        kind: "adjustment" as const,
      };
    });
    if (lines.some((line) => !line.description)) {
      toast.error("Description required", "Every line needs a description.");
      return;
    }
    await run("Draft saved", "Unable to save draft", () =>
      updateClientInvoiceDraft(invoice.id, {
        notes: notes.trim(),
        dueDate: dueDate || null,
        lines,
      }),
    );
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
                disabled={busy}
                onClick={() =>
                  void (async () => {
                    setBusy(true);
                    try {
                      await downloadClientInvoicePdf(
                        invoice.id,
                        `Invoice-${invoice.invoiceNumber}.pdf`,
                      );
                      toast.success("PDF downloaded");
                    } catch (error) {
                      toast.error(
                        "Unable to download PDF",
                        error instanceof Error
                          ? error.message
                          : "Please try again.",
                      );
                    } finally {
                      setBusy(false);
                    }
                  })()
                }
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                Download PDF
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
            {canEditDraft ? (
              <ActionButton
                disabled={busy}
                onClick={() => void saveDraft()}
              >
                Save draft
              </ActionButton>
            ) : null}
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
            {invoice.status === "issued" ||
            invoice.status === "partially_paid" ||
            invoice.status === "overdue" ||
            invoice.status === "paid" ? (
              <ActionButton
                disabled={busy}
                onClick={() =>
                  void (async () => {
                    setBusy(true);
                    try {
                      const next = await sendClientInvoice(invoice.id);
                      onChanged(next);
                      if (next.delivery?.skipped) {
                        toast.success(
                          "Invoice logged (email offline)",
                          next.delivery.message ||
                            `Would send to ${next.delivery.recipients.join(", ")} with PDF`,
                        );
                      } else {
                        toast.success(
                          "Invoice sent to client",
                          `${next.delivery?.recipients?.join(", ") || "Delivery queued."}${
                            next.delivery?.pdfAttached ? " · PDF attached" : ""
                          }`,
                        );
                      }
                    } catch (error) {
                      toast.error(
                        "Unable to send invoice",
                        error instanceof Error
                          ? error.message
                          : "Please try again.",
                      );
                    } finally {
                      setBusy(false);
                    }
                  })()
                }
              >
                Send to client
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
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={payAmount}
                    onChange={(event) =>
                      setPayAmount(formatAmountInput(event.target.value))
                    }
                    onBlur={() => {
                      const normalized = toApiAmountNumber(payAmount);
                      if (normalized == null) return;
                      setPayAmount(formatAmountInput(normalized.toFixed(2)));
                    }}
                    placeholder="0.00"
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
                disabled={busy || !((toApiAmountNumber(payAmount) ?? 0) > 0)}
                onClick={() =>
                  void run("Payment recorded", "Payment failed", async () => {
                    const amount = toApiAmountNumber(payAmount);
                    if (amount == null || amount <= 0) {
                      throw new Error("Enter a valid payment amount.");
                    }
                    const next = await recordClientInvoicePayment(invoice.id, {
                      amount,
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

          {canEditDraft ? (
            <section className="mt-6 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-medium text-navy">
                  Due date
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                    className={`mt-1 w-full ${fieldClass()}`}
                  />
                </label>
                <label className="block text-sm font-medium text-navy">
                  Notes
                  <input
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    className={`mt-1 w-full ${fieldClass()}`}
                  />
                </label>
              </div>
            </section>
          ) : null}

          <section className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-navy">Line items</h4>
              {canEditDraft ? (
                <button
                  type="button"
                  onClick={() =>
                    setDraftLines((prev) => [
                      ...prev,
                      {
                        key: `new-${Date.now()}`,
                        description: "",
                        quantity: "1",
                        unitAmount: "",
                      },
                    ])
                  }
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Add line
                </button>
              ) : null}
            </div>
            <div className="mt-2 overflow-x-auto rounded-xl border border-border">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Description</th>
                    <th className="px-3 py-2 font-semibold">Qty</th>
                    <th className="px-3 py-2 font-semibold">Unit</th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Amount
                    </th>
                    {canEditDraft ? (
                      <th className="px-3 py-2 text-right font-semibold">
                        /
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {canEditDraft
                    ? draftLines.map((line) => {
                        const qty = parseAmount(line.quantity) ?? 0;
                        const unit = toApiAmountNumber(line.unitAmount) ?? 0;
                        return (
                          <tr key={line.key} className="border-t border-border">
                            <td className="px-3 py-2">
                              <input
                                value={line.description}
                                onChange={(event) =>
                                  setDraftLines((prev) =>
                                    prev.map((row) =>
                                      row.key === line.key
                                        ? {
                                            ...row,
                                            description: event.target.value,
                                          }
                                        : row,
                                    ),
                                  )
                                }
                                className={`w-full min-w-[180px] ${fieldClass()}`}
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                value={line.quantity}
                                onChange={(event) =>
                                  setDraftLines((prev) =>
                                    prev.map((row) =>
                                      row.key === line.key
                                        ? {
                                            ...row,
                                            quantity: formatAmountInput(
                                              event.target.value,
                                            ),
                                          }
                                        : row,
                                    ),
                                  )
                                }
                                className={`w-24 ${fieldClass()}`}
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                value={line.unitAmount}
                                onChange={(event) =>
                                  setDraftLines((prev) =>
                                    prev.map((row) =>
                                      row.key === line.key
                                        ? {
                                            ...row,
                                            unitAmount: formatAmountInput(
                                              event.target.value,
                                            ),
                                          }
                                        : row,
                                    ),
                                  )
                                }
                                className={`w-28 ${fieldClass()}`}
                              />
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-navy">
                              {money(invoice.currency, qty * unit)}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftLines((prev) =>
                                    prev.filter((row) => row.key !== line.key),
                                  )
                                }
                                className="text-xs font-semibold text-danger hover:underline"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    : detail.lines.map((line) => (
                        <tr key={line.id} className="border-t border-border">
                          <td className="px-3 py-2 text-navy">
                            {line.description}
                          </td>
                          <td className="px-3 py-2 text-muted">
                            {line.quantity}
                          </td>
                          <td className="px-3 py-2 text-muted">
                            {money(invoice.currency, line.unitAmount)}
                          </td>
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
