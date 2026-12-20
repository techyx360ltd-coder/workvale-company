import { apiFetch } from "./client";

export type ApiExpenseClaimStatus =
  | "draft"
  | "pending"
  | "approved"
  | "rejected"
  | "paid";

export type ApiExpenseClaimKind = "reimbursement" | "company";

export type ApiExpenseClaimCategory =
  | "travel"
  | "accommodation"
  | "meals"
  | "transport"
  | "fuel"
  | "communication"
  | "office_supplies"
  | "equipment"
  | "software"
  | "training"
  | "uniforms"
  | "medical"
  | "client_entertainment"
  | "recruitment"
  | "maintenance"
  | "utilities"
  | "professional_services"
  | "bank_charges"
  | "marketing"
  | "supplies"
  | "other";

export type ApiExpenseClaimStep = {
  id: string;
  role: string;
  status: string;
  actor: string | null;
  actedAt: string | null;
  note: string | null;
};

export type ApiExpenseClaim = {
  id: string;
  reference: string;
  kind: ApiExpenseClaimKind;
  employeeId: string | null;
  employeeNumber: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientName: string | null;
  expenseDate: string;
  expenseDateLabel: string;
  category: ApiExpenseClaimCategory;
  amount: number;
  amountLabel: string;
  currency: string;
  description: string;
  receiptUrl: string | null;
  receiptName: string | null;
  status: ApiExpenseClaimStatus;
  assignedTo: string | null;
  notes: string | null;
  submittedAt: string | null;
  submittedLabel: string | null;
  paidAt: string | null;
  paidLabel: string | null;
  createdAt: string;
  createdLabel: string;
  workflowName: string;
  approvalSteps: ApiExpenseClaimStep[];
};

export type ApiExpenseClaimSummary = {
  draft: number;
  pending: number;
  approved: number;
  paid: number;
  open: number;
  monthTotal: number;
};

export async function getExpenseClaimSummary() {
  return apiFetch<ApiExpenseClaimSummary>(
    "/expenses/summary",
    { method: "GET" },
    "Unable to load expense summary.",
  );
}

export async function listExpenseClaims(params?: {
  status?: ApiExpenseClaimStatus;
  kind?: ApiExpenseClaimKind;
  category?: ApiExpenseClaimCategory;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.kind) query.set("kind", params.kind);
  if (params?.category) query.set("category", params.category);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ items: ApiExpenseClaim[] }>(
    `/expenses${suffix}`,
    { method: "GET" },
    "Unable to load expenses.",
  );
}

export async function getExpenseClaim(id: string) {
  return apiFetch<ApiExpenseClaim>(
    `/expenses/${id}`,
    { method: "GET" },
    "Unable to load expense claim.",
  );
}

export async function createExpenseClaim(payload: {
  kind?: ApiExpenseClaimKind;
  employeeId?: string;
  incurredByEmployeeId?: string;
  expenseDate: string;
  category: ApiExpenseClaimCategory;
  amount: string;
  currency?: string;
  description: string;
  clientId?: string;
  receiptUrl?: string;
  receiptName?: string;
  notes?: string;
}) {
  return apiFetch<ApiExpenseClaim>(
    "/expenses",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create expense claim.",
  );
}

export async function patchExpenseClaim(
  id: string,
  payload: Partial<{
    kind: ApiExpenseClaimKind;
    employeeId: string | null;
    expenseDate: string;
    category: ApiExpenseClaimCategory;
    amount: string;
    currency: string;
    description: string;
    clientId: string | null;
    receiptUrl: string | null;
    receiptName: string | null;
    notes: string | null;
  }>,
) {
  return apiFetch<ApiExpenseClaim>(
    `/expenses/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update expense claim.",
  );
}

export async function submitExpenseClaim(id: string) {
  return apiFetch<ApiExpenseClaim>(
    `/expenses/${id}/submit`,
    { method: "POST" },
    "Unable to submit expense claim.",
  );
}

export async function postExpenseClaimDecision(
  id: string,
  payload: { decision: "approve" | "reject"; note?: string },
) {
  return apiFetch<ApiExpenseClaim>(
    `/expenses/${id}/decisions`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to update expense claim.",
  );
}

export async function markExpenseClaimPaid(id: string) {
  return apiFetch<ApiExpenseClaim>(
    `/expenses/${id}/mark-paid`,
    { method: "POST" },
    "Unable to mark expense as paid.",
  );
}

export async function markExpenseClaimsPaidBulk(ids: string[]) {
  return apiFetch<{ updated: number; ids: string[] }>(
    "/expenses/mark-paid/bulk",
    {
      method: "POST",
      body: JSON.stringify({ ids }),
    },
    "Unable to mark expenses as paid.",
  );
}
