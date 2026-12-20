import { apiFetch, readErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody } from "./client";
import type { ApiPayrollOption } from "./payroll";

export type ApiClientBillingModel =
  | "per_employee_month"
  | "fixed_fee"
  | "hybrid"
  | "placement";

export type ApiClientBillingPolicy = {
  version: 1;
  currency: string;
  invoicePrefix: string;
  generationMode: "manual" | "automatic";
  dueDays: number;
  paymentTermsLabel: string;
  taxMode: "off" | "exclusive" | "inclusive";
  taxRate: number;
  taxLabel: string;
  approvalRequired: boolean;
  defaultBillingModel: ApiClientBillingModel;
  billableAttendanceStatuses: string[];
  warnIfPayrollUnlocked: boolean;
};

export async function getClientBillingPolicy() {
  return apiFetch<{
    policy: ApiClientBillingPolicy;
    defaults: ApiClientBillingPolicy;
    options: Record<string, ApiPayrollOption[]>;
  }>(
    "/client-billing/policy",
    { method: "GET" },
    "Unable to load client billing policy.",
  );
}

export async function updateClientBillingPolicy(
  payload: Partial<ApiClientBillingPolicy>,
) {
  return apiFetch<{
    policy: ApiClientBillingPolicy;
    defaults: ApiClientBillingPolicy;
    options: Record<string, ApiPayrollOption[]>;
  }>(
    "/client-billing/policy",
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to save client billing policy.",
  );
}

export type ApiClientBillingPeriodStatus =
  | "draft"
  | "ready"
  | "invoicing"
  | "closed";

export type ApiClientInvoiceStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "issued"
  | "partially_paid"
  | "paid"
  | "void"
  | "overdue";

export type ApiClientBillingPeriod = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  clientId: string | null;
  payrollPeriodId: string | null;
  currency: string;
  status: ApiClientBillingPeriodStatus;
  clientCount: number;
  invoiceCount: number;
  warningCount: number;
  totalSubtotal: number;
  totalTax: number;
  totalAmount: number;
  generatedAt: string | null;
  notes: string;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiClientInvoice = {
  id: string;
  billingPeriodId: string;
  clientId: string;
  clientName: string | null;
  contractId: string | null;
  invoiceNumber: string;
  status: ApiClientInvoiceStatus;
  currency: string;
  billingModel: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string | null;
  paymentTermsLabel: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  taxMode: string;
  taxRate: number;
  taxLabel: string;
  lineCount: number;
  warnings: string[];
  notes: string;
  workflowId: string | null;
  submittedAt: string | null;
  submittedByUserId: string | null;
  assignedTo: string | null;
  approvedAt: string | null;
  approvedByUserId: string | null;
  issuedAt: string | null;
  issuedByUserId: string | null;
  voidedAt: string | null;
  voidedByUserId: string | null;
  voidReason: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiClientInvoiceLine = {
  id: string;
  sortOrder: number;
  kind: "deployment" | "contract_fee" | "adjustment" | "tax";
  description: string;
  quantity: number;
  unitAmount: number;
  amount: number;
  deploymentId: string | null;
  employeeId: string | null;
  contractId: string | null;
  snapshot: Record<string, unknown>;
};

export async function listClientBillingPeriods(status?: string) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetch<{
    items: ApiClientBillingPeriod[];
    stats: {
      total: number;
      draft: number;
      ready: number;
      invoicing: number;
      closed: number;
    };
  }>(
    `/client-billing/periods${qs}`,
    { method: "GET" },
    "Unable to load billing periods.",
  );
}

export async function createClientBillingPeriod(payload: {
  name: string;
  startDate: string;
  endDate: string;
  clientId?: string | null;
  payrollPeriodId?: string | null;
  currency?: string;
  notes?: string;
}) {
  return apiFetch<ApiClientBillingPeriod>(
    "/client-billing/periods",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create billing period.",
  );
}

export async function getClientBillingPeriod(periodId: string) {
  return apiFetch<ApiClientBillingPeriod>(
    `/client-billing/periods/${periodId}`,
    { method: "GET" },
    "Unable to load billing period.",
  );
}

export async function deleteClientBillingPeriod(periodId: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/client-billing/periods/${periodId}`,
    { method: "DELETE" },
    "Unable to delete billing period.",
  );
}

export async function generateClientBillingPeriod(periodId: string) {
  return apiFetch<{
    period: ApiClientBillingPeriod;
    invoices: ApiClientInvoice[];
    skippedLockedClients: string[];
  }>(
    `/client-billing/periods/${periodId}/generate`,
    { method: "POST" },
    "Unable to generate client invoices.",
  );
}

export async function listClientBillingPeriodInvoices(periodId: string) {
  return apiFetch<{
    items: ApiClientInvoice[];
    stats: Record<string, number>;
  }>(
    `/client-billing/periods/${periodId}/invoices`,
    { method: "GET" },
    "Unable to load period invoices.",
  );
}

export async function listClientInvoices(params?: {
  status?: string;
  clientId?: string;
  billingPeriodId?: string;
  search?: string;
}) {
  const search = new URLSearchParams();
  if (params?.status) search.set("status", params.status);
  if (params?.clientId) search.set("clientId", params.clientId);
  if (params?.billingPeriodId) {
    search.set("billingPeriodId", params.billingPeriodId);
  }
  if (params?.search) search.set("search", params.search);
  const qs = search.toString() ? `?${search.toString()}` : "";
  return apiFetch<{
    items: ApiClientInvoice[];
    stats: Record<string, number>;
  }>(
    `/client-billing/invoices${qs}`,
    { method: "GET" },
    "Unable to load client invoices.",
  );
}

export type ApiClientInvoiceIssuer = {
  name: string;
  tradingName: string | null;
  logoUrl: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  registrationNumber: string | null;
  address: string | null;
};

export type ApiClientInvoiceBillTo = {
  name: string | null;
  registrationNumber: string | null;
  address: string | null;
};

export type ApiClientInvoiceSignatory = {
  userId: string;
  name: string;
  email: string;
  jobTitle: string | null;
  signatureUrl: string | null;
};

export type ApiClientInvoicePayment = {
  id: string;
  amount: number;
  paidAt: string;
  method: string;
  reference: string | null;
  notes: string;
  recordedByUserId: string | null;
  createdAt: string;
};

export type ApiClientInvoiceApprovalStep = {
  id: string;
  sortOrder: number;
  role: string;
  status: "completed" | "current" | "upcoming" | "rejected" | "skipped";
  actorUserId: string | null;
  actedAt: string | null;
  note: string | null;
};

export async function getClientInvoice(invoiceId: string) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
  }>(
    `/client-billing/invoices/${invoiceId}`,
    { method: "GET" },
    "Unable to load client invoice.",
  );
}

export type CreateClientInvoiceLinePayload = {
  description: string;
  quantity: number;
  unitAmount: number;
  kind?: "deployment" | "contract_fee" | "adjustment";
};

export async function createClientInvoice(payload: {
  clientId: string;
  periodStart: string;
  periodEnd: string;
  billingPeriodId?: string;
  contractId?: string;
  dueDate?: string;
  notes?: string;
  lines: CreateClientInvoiceLinePayload[];
}) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
  }>(
    "/client-billing/invoices",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create invoice.",
  );
}

export async function updateClientInvoiceDraft(
  invoiceId: string,
  payload: {
    periodStart?: string;
    periodEnd?: string;
    dueDate?: string | null;
    notes?: string;
    lines?: CreateClientInvoiceLinePayload[];
  },
) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
  }>(
    `/client-billing/invoices/${invoiceId}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update invoice draft.",
  );
}

export type ApiReceivablesSummary = {
  outstanding: number;
  overdue: number;
  collectedMonth: number;
  openInvoices: number;
  currency: string;
  asOf: string;
};

export type ApiReceivablesAgingRow = {
  clientId: string;
  clientName: string;
  current: number;
  days1to30: number;
  days31to60: number;
  days61to90: number;
  days90plus: number;
  total: number;
  invoiceCount: number;
  oldestDueDate: string | null;
};

export type ApiReceivablesPayment = ApiClientInvoicePayment & {
  invoiceId: string;
  invoiceNumber: string | null;
  clientId: string | null;
  clientName: string | null;
  currency: string;
};

export type ApiReceivablesOverview = {
  summary: ApiReceivablesSummary;
  aging: ApiReceivablesAgingRow[];
  openInvoices: ApiClientInvoice[];
  recentPayments: ApiReceivablesPayment[];
};

export async function getReceivablesOverview(params?: {
  clientId?: string;
  search?: string;
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<ApiReceivablesOverview>(
    `/client-billing/receivables${suffix}`,
    { method: "GET" },
    "Unable to load receivables.",
  );
}

export async function submitClientInvoice(invoiceId: string) {
  return getClientInvoiceAction(invoiceId, "submit", undefined, "Unable to submit invoice.");
}

export async function approveClientInvoice(
  invoiceId: string,
  note?: string,
) {
  return getClientInvoiceAction(
    invoiceId,
    "approve",
    note ? { note } : {},
    "Unable to approve invoice.",
  );
}

export async function rejectClientInvoice(invoiceId: string, note: string) {
  return getClientInvoiceAction(
    invoiceId,
    "reject",
    { note },
    "Unable to reject invoice.",
  );
}

export async function sendClientInvoice(
  invoiceId: string,
  payload?: { emails?: string[] },
) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
    delivery: {
      recipients: string[];
      provider: string;
      skipped: boolean;
      message: string | null;
      pdfAttached?: boolean;
      pdfFileName?: string;
    };
  }>(
    `/client-billing/invoices/${invoiceId}/send`,
    {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    },
    "Unable to send invoice.",
  );
}

export async function downloadClientInvoicePdf(
  invoiceId: string,
  fileName?: string,
) {
  const response = await sessionFetch(
    `/client-billing/invoices/${invoiceId}/pdf`,
    { method: "GET" },
  );

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(
      readErrorMessage(data, "Unable to download invoice PDF."),
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || `Invoice-${invoiceId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function issueClientInvoice(invoiceId: string) {
  return getClientInvoiceAction(invoiceId, "issue", undefined, "Unable to issue invoice.");
}

export async function voidClientInvoice(invoiceId: string, reason: string) {
  return getClientInvoiceAction(
    invoiceId,
    "void",
    { reason },
    "Unable to void invoice.",
  );
}

export async function recordClientInvoicePayment(
  invoiceId: string,
  payload: {
    amount: number;
    paidAt: string;
    method?: "bank_transfer" | "cash" | "cheque" | "other";
    reference?: string;
    notes?: string;
  },
) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
  }>(
    `/client-billing/invoices/${invoiceId}/payments`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to record payment.",
  );
}

export async function refreshClientBillingOverdue() {
  return apiFetch<{
    scanned: number;
    markedOverdue: number;
    clearedOverdue: number;
    asOf: string;
  }>(
    "/client-billing/overdue/refresh",
    { method: "POST" },
    "Unable to refresh overdue invoices.",
  );
}

async function getClientInvoiceAction(
  invoiceId: string,
  action: "submit" | "approve" | "reject" | "issue" | "void",
  body: Record<string, unknown> | undefined,
  errorMessage: string,
) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
  }>(
    `/client-billing/invoices/${invoiceId}/${action}`,
    {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    errorMessage,
  );
}
