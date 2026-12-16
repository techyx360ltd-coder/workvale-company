"use client";

import type {
  ApiClientInvoice,
  ApiClientInvoiceBillTo,
  ApiClientInvoiceIssuer,
  ApiClientInvoiceLine,
  ApiClientInvoiceSignatory,
} from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { printDocument, usePrintDocument } from "@/lib/use-print-document";

function money(currency: string, value: number) {
  return formatMoney(value, currency);
}

function statusLabel(status: ApiClientInvoice["status"]) {
  return status.replaceAll("_", " ");
}

export function ClientInvoiceView({
  invoice,
  lines,
  issuer,
  billTo,
  signatory,
  onClose,
}: {
  invoice: ApiClientInvoice;
  lines: ApiClientInvoiceLine[];
  issuer: ApiClientInvoiceIssuer;
  billTo: ApiClientInvoiceBillTo;
  signatory: ApiClientInvoiceSignatory | null;
  onClose: () => void;
}) {
  usePrintDocument();
  const companyName = issuer.tradingName || issuer.name;
  const displayLines = lines.filter((line) => line.kind !== "tax");
  const taxLines = lines.filter((line) => line.kind === "tax");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center print:static print:bg-white print:p-0">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl print:max-h-none print:max-w-none print:rounded-none print:p-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
          <div>
            <h3 className="text-lg font-bold text-navy">Invoice</h3>
            <p className="text-sm text-muted">{invoice.invoiceNumber}</p>
          </div>
          <div className="flex gap-2">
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
          className="mt-4 border border-border print:mt-0 print:border-0"
        >
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-5">
            <div className="flex items-start gap-3">
              {issuer.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={issuer.logoUrl}
                  alt=""
                  className="h-14 w-14 rounded-lg object-contain"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-navy text-sm font-bold text-white">
                  {companyName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-base font-bold text-navy">{companyName}</p>
                {issuer.tradingName ? (
                  <p className="text-xs text-muted">{issuer.name}</p>
                ) : null}
                {issuer.registrationNumber ? (
                  <p className="mt-1 text-xs text-muted">
                    RC {issuer.registrationNumber}
                  </p>
                ) : null}
                {issuer.address ? (
                  <p className="mt-1 whitespace-pre-line text-xs text-muted">
                    {issuer.address}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-muted">
                  {[issuer.email, issuer.phone, issuer.website]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold tracking-tight text-navy">
                INVOICE
              </p>
              <p className="mt-1 text-sm font-semibold text-navy">
                {invoice.invoiceNumber}
              </p>
              <p className="mt-1 text-xs capitalize text-muted">
                Status: {statusLabel(invoice.status)}
              </p>
            </div>
          </header>

          <div className="grid gap-4 border-b border-border px-5 py-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Bill to
              </p>
              <p className="mt-1 font-semibold text-navy">
                {billTo.name || invoice.clientName || "Client"}
              </p>
              {billTo.registrationNumber ? (
                <p className="text-xs text-muted">
                  RC {billTo.registrationNumber}
                </p>
              ) : null}
              {billTo.address ? (
                <p className="mt-1 whitespace-pre-line text-sm text-muted">
                  {billTo.address}
                </p>
              ) : null}
            </div>
            <div className="sm:text-right">
              <MetaRow
                label="Period"
                value={`${invoice.periodStart} → ${invoice.periodEnd}`}
              />
              <MetaRow
                label="Issued"
                value={
                  invoice.issuedAt
                    ? new Date(invoice.issuedAt).toLocaleDateString()
                    : "—"
                }
              />
              <MetaRow label="Due" value={invoice.dueDate || "—"} />
              {invoice.paymentTermsLabel ? (
                <MetaRow label="Terms" value={invoice.paymentTermsLabel} />
              ) : null}
            </div>
          </div>

          <div className="overflow-x-auto px-5 py-4">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs tracking-wide text-muted uppercase">
                  <th className="py-2 pr-3 font-semibold">Description</th>
                  <th className="py-2 pr-3 text-right font-semibold">Qty</th>
                  <th className="py-2 pr-3 text-right font-semibold">Rate</th>
                  <th className="py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {displayLines.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-muted">
                      No line items
                    </td>
                  </tr>
                ) : (
                  displayLines.map((line) => (
                    <tr key={line.id} className="border-b border-border/70">
                      <td className="py-3 pr-3 text-navy">{line.description}</td>
                      <td className="py-3 pr-3 text-right text-navy">
                        {line.quantity.toLocaleString()}
                      </td>
                      <td className="py-3 pr-3 text-right text-navy">
                        {money(invoice.currency, line.unitAmount)}
                      </td>
                      <td className="py-3 text-right font-semibold text-navy">
                        {money(invoice.currency, line.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 border-t border-border px-5 py-5 sm:grid-cols-[1fr_240px]">
            <div>
              {invoice.notes ? (
                <>
                  <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                    Notes
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-navy">
                    {invoice.notes}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted">
                  Thank you for your business.
                </p>
              )}
              {invoice.warnings.length > 0 ? (
                <ul className="mt-3 space-y-1 text-xs text-warning">
                  {invoice.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div className="space-y-2 rounded-xl bg-surface px-4 py-3">
              <TotalRow
                label="Subtotal"
                value={money(invoice.currency, invoice.subtotal)}
              />
              {taxLines.map((line) => (
                <TotalRow
                  key={line.id}
                  label={line.description || invoice.taxLabel || "Tax"}
                  value={money(invoice.currency, line.amount)}
                />
              ))}
              {taxLines.length === 0 && invoice.taxAmount > 0 ? (
                <TotalRow
                  label={invoice.taxLabel || "Tax"}
                  value={money(invoice.currency, invoice.taxAmount)}
                />
              ) : null}
              <TotalRow
                label="Total"
                value={money(invoice.currency, invoice.totalAmount)}
                emphasize
              />
              {invoice.amountPaid > 0 ? (
                <>
                  <TotalRow
                    label="Paid"
                    value={money(invoice.currency, invoice.amountPaid)}
                  />
                  <TotalRow
                    label="Balance due"
                    value={money(invoice.currency, invoice.balanceDue)}
                    emphasize
                  />
                </>
              ) : null}
            </div>
          </div>

          <footer className="grid gap-6 border-t border-border px-5 py-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Authorised signature
              </p>
              {signatory?.signatureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={signatory.signatureUrl}
                  alt=""
                  className="mt-3 h-16 max-w-[220px] object-contain"
                />
              ) : (
                <div className="mt-3 h-16 w-full max-w-[220px] border-b border-dashed border-border" />
              )}
              <p className="mt-2 text-sm font-semibold text-navy">
                {signatory?.name || "—"}
              </p>
              {signatory?.jobTitle ? (
                <p className="text-xs text-muted">{signatory.jobTitle}</p>
              ) : null}
              {!signatory?.signatureUrl ? (
                <p className="mt-1 text-xs text-muted print:hidden">
                  Upload a signature in My Profile to show it here.
                </p>
              ) : null}
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                From
              </p>
              <p className="mt-2 text-sm font-semibold text-navy">{companyName}</p>
              {issuer.email ? (
                <p className="text-xs text-muted">{issuer.email}</p>
              ) : null}
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm text-navy">
      <span className="text-muted">{label}: </span>
      {value}
    </p>
  );
}

function TotalRow({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className={emphasize ? "font-semibold text-navy" : "text-muted"}>
        {label}
      </span>
      <span
        className={
          emphasize ? "text-base font-bold text-primary" : "font-semibold text-navy"
        }
      >
        {value}
      </span>
    </div>
  );
}
