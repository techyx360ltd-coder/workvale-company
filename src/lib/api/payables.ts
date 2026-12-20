import { apiFetch } from "./client";

export type ApiPayablesExpenseItem = {
  id: string;
  reference: string;
  kind: "reimbursement" | "company";
  category: string;
  amount: number;
  currency: string;
  description: string;
  expenseDate: string;
  employeeId: string | null;
  employeeNumber: string;
  employeeName: string;
  createdAt: string;
};

export type ApiPayablesPayrollRecord = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  netPay: number;
  paymentStatus: "unpaid" | "partial" | "paid";
};

export type ApiPayablesPayrollPeriod = {
  id: string;
  name: string;
  status: string;
  currency: string;
  startDate: string;
  endDate: string;
  unpaidCount: number;
  partialCount: number;
  unpaidTotal: number;
  unpaidRecordIds: string[];
  partialRecordIds: string[];
  payableRecordIds: string[];
  records: ApiPayablesPayrollRecord[];
};

export type ApiPayablesOverview = {
  summary: {
    expensesDue: number;
    expensesCount: number;
    payrollDue: number;
    payrollUnpaidRecords: number;
    payrollPeriods: number;
    totalDue: number;
    currency: string;
  };
  expenses: ApiPayablesExpenseItem[];
  payrollPeriods: ApiPayablesPayrollPeriod[];
};

export async function getPayablesOverview() {
  return apiFetch<ApiPayablesOverview>(
    "/payables",
    { method: "GET" },
    "Unable to load payables.",
  );
}
