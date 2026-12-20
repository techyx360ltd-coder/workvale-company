import { apiFetch } from "./client";

export type ApiDashboardActivity = {
  id: string;
  activity: string;
  subject: string;
  status: "Completed" | "Pending";
  href: string;
  occurredAt: string;
};

export type ApiDashboardAttention = {
  key: string;
  text: string;
  href: string;
  count: number;
};

/** A section is null when the signed-in role cannot read that module. */
export type ApiDashboardSummary = {
  generatedAt: string;
  date: string;
  workforce: {
    total: number;
    outsourced: number;
    internal: number;
    deployed: number | null;
    undeployed: number | null;
    onLeave: number | null;
  } | null;
  clients: { total: number; active: number } | null;
  leave: { pending: number } | null;
  attendance: {
    present: number;
    absent: number;
    late: number;
    onLeave: number;
    submitted: number;
    notSubmitted: number;
  } | null;
  recruitment: {
    openVacancies: number;
    totalApplicants: number;
    shortlisted: number;
    interviews: number;
    selected: number;
  } | null;
  attention: ApiDashboardAttention[];
  activity: ApiDashboardActivity[];
  /** Null when the signed-in role cannot read billing, expenses, or payroll. */
  finance: {
    currency: string;
    outstandingReceivables: number | null;
    overdueReceivables: number | null;
    collectedThisMonth: number | null;
    openInvoiceCount: number | null;
    overdueInvoiceCount: number | null;
    expensesAwaitingPayment: number | null;
    expensesAwaitingPaymentCount: number | null;
    expensesPendingApproval: number | null;
    payrollUnpaid: number | null;
    payrollUnpaidRecords: number | null;
  } | null;
};

export async function getDashboardSummary() {
  return apiFetch<ApiDashboardSummary>(
    "/dashboard/summary",
    { method: "GET" },
    "Unable to load dashboard.",
  );
}
