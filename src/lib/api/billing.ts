import { apiFetch, readErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody } from "./client";

export type ApiCompanyPlatformInvoice = {
  id: string;
  invoiceNumber: string;
  status: "open" | "overdue" | "paid" | "void";
  amount: number;
  currency: string;
  issuedAt: string;
  dueAt: string;
  paidAt: string | null;
  periodLabel: string | null;
  subscriptionPlan: string | null;
  billingCycle: string | null;
  payable: boolean;
};

export async function listCompanyPlatformInvoices() {
  return apiFetch<{
    items: ApiCompanyPlatformInvoice[];
    onlinePaymentEnabled: boolean;
  }>(
    "/billing/platform-invoices",
    { method: "GET" },
    "Unable to load your WorkVale invoices.",
  );
}

export async function startPlatformInvoiceCheckout(invoiceId: string) {
  return apiFetch<{ checkoutUrl: string; expiresAt: string | null; reference: string }>(
    `/billing/platform-invoices/${invoiceId}/checkout`,
    { method: "POST" },
    "Unable to start payment.",
  );
}

export async function downloadCompanyPlatformInvoicePdf(
  invoiceId: string,
  invoiceNumber: string,
) {
  const response = await sessionFetch(
    `/billing/platform-invoices/${invoiceId}/pdf`,
    { method: "GET" },
  );
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to download invoice PDF."));
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${invoiceNumber}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
