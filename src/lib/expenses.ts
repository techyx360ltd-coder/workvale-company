import type {
  ApiExpenseClaim,
  ApiExpenseClaimCategory,
  ApiExpenseClaimKind,
  ApiExpenseClaimStatus,
} from "@/lib/api";
import { formatMoney } from "@/lib/money";

export type ExpenseClaimStatus =
  | "Draft"
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Paid";

export type ExpenseClaimKind = "Staff reimbursement" | "Company expense";

export type ExpenseClaimCategory =
  | "Travel"
  | "Accommodation"
  | "Meals & entertainment"
  | "Transport"
  | "Fuel"
  | "Communication"
  | "Office supplies"
  | "Equipment"
  | "Software & subscriptions"
  | "Training & development"
  | "Uniforms & PPE"
  | "Medical & health"
  | "Client entertainment"
  | "Recruitment"
  | "Maintenance & repairs"
  | "Utilities"
  | "Professional services"
  | "Bank charges"
  | "Marketing"
  | "Supplies"
  | "Other";

export type ExpenseClaimStep = {
  id: string;
  role: string;
  status: "completed" | "current" | "upcoming" | "rejected" | "skipped";
  actor: string | null;
  actedAt: string | null;
  note: string | null;
};

export type ExpenseClaimRecord = {
  id: string;
  reference: string;
  kind: ExpenseClaimKind;
  employeeId: string | null;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  accent: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientName: string | null;
  expenseDate: string;
  expenseDateLabel: string;
  category: ExpenseClaimCategory;
  amount: number;
  amountLabel: string;
  currency: string;
  description: string;
  receiptUrl: string | null;
  receiptName: string | null;
  status: ExpenseClaimStatus;
  assignedTo: string | null;
  notes: string | null;
  submittedLabel: string | null;
  paidLabel: string | null;
  createdLabel: string;
  workflowName: string;
  approvalSteps: ExpenseClaimStep[];
};

export const expenseClaimStatusOptions: ExpenseClaimStatus[] = [
  "Draft",
  "Pending",
  "Approved",
  "Rejected",
  "Paid",
];

export const expenseClaimKindOptions: ExpenseClaimKind[] = [
  "Staff reimbursement",
  "Company expense",
];

export const expenseClaimCategoryOptions: ExpenseClaimCategory[] = [
  "Travel",
  "Accommodation",
  "Meals & entertainment",
  "Transport",
  "Fuel",
  "Communication",
  "Office supplies",
  "Equipment",
  "Software & subscriptions",
  "Training & development",
  "Uniforms & PPE",
  "Medical & health",
  "Client entertainment",
  "Recruitment",
  "Maintenance & repairs",
  "Utilities",
  "Professional services",
  "Bank charges",
  "Marketing",
  "Supplies",
  "Other",
];

const ACCENTS = [
  "#d4921a",
  "#2857FF",
  "#08bb1e",
  "#1f9e8f",
  "#e11d48",
  "#7c3aed",
  "#64748b",
];

function accentForId(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash + id.charCodeAt(i) * (i + 1)) % ACCENTS.length;
  }
  return ACCENTS[hash] ?? ACCENTS[0];
}

function initialsForName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

const STATUS_FROM_API: Record<string, ExpenseClaimStatus> = {
  draft: "Draft",
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  paid: "Paid",
};

const STATUS_TO_API: Record<ExpenseClaimStatus, ApiExpenseClaimStatus> = {
  Draft: "draft",
  Pending: "pending",
  Approved: "approved",
  Rejected: "rejected",
  Paid: "paid",
};

const KIND_FROM_API: Record<string, ExpenseClaimKind> = {
  reimbursement: "Staff reimbursement",
  company: "Company expense",
};

const KIND_TO_API: Record<ExpenseClaimKind, ApiExpenseClaimKind> = {
  "Staff reimbursement": "reimbursement",
  "Company expense": "company",
};

const CATEGORY_FROM_API: Record<string, ExpenseClaimCategory> = {
  travel: "Travel",
  accommodation: "Accommodation",
  meals: "Meals & entertainment",
  transport: "Transport",
  fuel: "Fuel",
  communication: "Communication",
  office_supplies: "Office supplies",
  equipment: "Equipment",
  software: "Software & subscriptions",
  training: "Training & development",
  uniforms: "Uniforms & PPE",
  medical: "Medical & health",
  client_entertainment: "Client entertainment",
  recruitment: "Recruitment",
  maintenance: "Maintenance & repairs",
  utilities: "Utilities",
  professional_services: "Professional services",
  bank_charges: "Bank charges",
  marketing: "Marketing",
  supplies: "Supplies",
  other: "Other",
};

const CATEGORY_TO_API: Record<ExpenseClaimCategory, ApiExpenseClaimCategory> = {
  Travel: "travel",
  Accommodation: "accommodation",
  "Meals & entertainment": "meals",
  Transport: "transport",
  Fuel: "fuel",
  Communication: "communication",
  "Office supplies": "office_supplies",
  Equipment: "equipment",
  "Software & subscriptions": "software",
  "Training & development": "training",
  "Uniforms & PPE": "uniforms",
  "Medical & health": "medical",
  "Client entertainment": "client_entertainment",
  Recruitment: "recruitment",
  "Maintenance & repairs": "maintenance",
  Utilities: "utilities",
  "Professional services": "professional_services",
  "Bank charges": "bank_charges",
  Marketing: "marketing",
  Supplies: "supplies",
  Other: "other",
};

export function toApiExpenseClaimStatus(
  status: ExpenseClaimStatus,
): ApiExpenseClaimStatus {
  return STATUS_TO_API[status];
}

export function toApiExpenseClaimKind(
  kind: ExpenseClaimKind,
): ApiExpenseClaimKind {
  return KIND_TO_API[kind];
}

export function toApiExpenseClaimCategory(
  category: ExpenseClaimCategory,
): ApiExpenseClaimCategory {
  return CATEGORY_TO_API[category];
}

export function mapApiExpenseClaim(row: ApiExpenseClaim): ExpenseClaimRecord {
  const employeeName = row.employeeName || "Company expense";
  return {
    id: row.id,
    reference: row.reference,
    kind: KIND_FROM_API[row.kind] ?? "Staff reimbursement",
    employeeId: row.employeeId,
    employeeNumber: row.employeeNumber,
    employeeName,
    initials: initialsForName(employeeName),
    accent: accentForId(row.id),
    jobTitle: row.jobTitle,
    department: row.department,
    workLocation: row.workLocation,
    clientId: row.clientId,
    clientName: row.clientName,
    expenseDate: row.expenseDate,
    expenseDateLabel: row.expenseDateLabel,
    category: CATEGORY_FROM_API[row.category] ?? "Other",
    amount: row.amount,
    amountLabel: formatMoney(row.amount, row.currency || "NGN"),
    currency: row.currency,
    description: row.description,
    receiptUrl: row.receiptUrl,
    receiptName: row.receiptName,
    status: STATUS_FROM_API[row.status] ?? "Draft",
    assignedTo: row.assignedTo,
    notes: row.notes,
    submittedLabel: row.submittedLabel,
    paidLabel: row.paidLabel,
    createdLabel: row.createdLabel,
    workflowName: row.workflowName,
    approvalSteps: (row.approvalSteps ?? []).map((step) => ({
      id: step.id,
      role: step.role,
      status: (step.status as ExpenseClaimStep["status"]) ?? "upcoming",
      actor: step.actor,
      actedAt: step.actedAt,
      note: step.note,
    })),
  };
}
