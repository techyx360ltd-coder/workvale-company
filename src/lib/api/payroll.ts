import { apiFetch, readErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody } from "./client";

export type ApiPayrollFrequency = "monthly" | "weekly" | "biweekly";
export type ApiPayrollPayType = "monthly" | "daily" | "hourly" | "contract";
export type ApiPayrollPopulation = "all" | "internal" | "outsourced";
export type ApiPayrollOvertimeMode = "off" | "attendance_hours" | "multiplier";
export type ApiPayrollAttendanceGate = "allow" | "warn" | "block";
export type ApiPayrollApprovalMode = "single" | "prepare_then_approve";
export type ApiPayComponentKind = "earning" | "deduction";
export type ApiPayComponentCalculation =
  | "employee_amount"
  | "fixed"
  | "percentage_of_basic";

export type ApiPayrollPolicy = {
  version: 1;
  frequency: ApiPayrollFrequency;
  cutOffDay: number;
  paymentDay: number;
  currency: string;
  defaultPayType: ApiPayrollPayType;
  defaultPopulation: ApiPayrollPopulation;
  standardWorkDaysPerWeek: number;
  standardHoursPerDay: number;
  overtimeMode: ApiPayrollOvertimeMode;
  overtimeMultiplier: number;
  weekendOvertimeMultiplier: number;
  attendanceGate: ApiPayrollAttendanceGate;
  approvalMode: ApiPayrollApprovalMode;
  allowReopenLocked: boolean;
  payslipOnLock: boolean;
  unpaidAttendanceStatuses: string[];
  unpaidLeaveReducesPay: boolean;
};

export type ApiPayComponent = {
  id: string;
  code: string;
  name: string;
  kind: ApiPayComponentKind;
  calculation: ApiPayComponentCalculation;
  defaultAmount: number | null;
  percentage: number | null;
  isActive: boolean;
  isSystem: boolean;
  sortOrder: number;
  taxable: boolean;
  description: string;
  updatedAt: string;
};

export type ApiPayrollOption = { value: string; label: string };

export async function getPayrollPolicy() {
  return apiFetch<{
    policy: ApiPayrollPolicy;
    defaults: ApiPayrollPolicy;
    options: Record<string, ApiPayrollOption[]>;
  }>("/payroll/policy", { method: "GET" }, "Unable to load payroll policy.");
}

export async function updatePayrollPolicy(payload: Partial<ApiPayrollPolicy>) {
  return apiFetch<{
    policy: ApiPayrollPolicy;
    defaults: ApiPayrollPolicy;
    options: Record<string, ApiPayrollOption[]>;
  }>(
    "/payroll/policy",
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to save payroll policy.",
  );
}

export async function listPayComponents() {
  return apiFetch<{
    items: ApiPayComponent[];
    stats: {
      total: number;
      active: number;
      earnings: number;
      deductions: number;
    };
  }>("/payroll/components", { method: "GET" }, "Unable to load pay components.");
}

export async function createPayComponent(payload: {
  code: string;
  name: string;
  kind: ApiPayComponentKind;
  calculation: ApiPayComponentCalculation;
  defaultAmount?: number | null;
  percentage?: number | null;
  isActive?: boolean;
  sortOrder?: number;
  taxable?: boolean;
  description?: string;
}) {
  return apiFetch<ApiPayComponent>(
    "/payroll/components",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create pay component.",
  );
}

export async function updatePayComponent(
  id: string,
  payload: Partial<{
    name: string;
    kind: ApiPayComponentKind;
    calculation: ApiPayComponentCalculation;
    defaultAmount: number | null;
    percentage: number | null;
    isActive: boolean;
    sortOrder: number;
    taxable: boolean;
    description: string;
  }>,
) {
  return apiFetch<ApiPayComponent>(
    `/payroll/components/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update pay component.",
  );
}

export async function deletePayComponent(id: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/payroll/components/${id}`,
    { method: "DELETE" },
    "Unable to delete pay component.",
  );
}

export async function getPayrollOverview() {
  return apiFetch<{
    policy: ApiPayrollPolicy;
    components: {
      items: ApiPayComponent[];
      stats: {
        total: number;
        active: number;
        earnings: number;
        deductions: number;
      };
    };
    structures: {
      stats: {
        totalEmployees: number;
        ready: number;
        missing: number;
        withOverrides: number;
      };
    };
    periods: {
      stats: {
        total: number;
        draft: number;
        review: number;
        pendingApproval: number;
        approved: number;
        locked: number;
      };
    };
    phase: { current: number; label: string; next: string };
  }>("/payroll/overview", { method: "GET" }, "Unable to load payroll overview.");
}

export type ApiSalaryPayType = "monthly" | "daily" | "hourly" | "contract";

export type ApiSalaryStructureLine = {
  componentId: string;
  amount: number;
  code?: string | null;
  name?: string;
  kind?: ApiPayComponentKind | null;
  calculation?: ApiPayComponentCalculation | null;
};

export type ApiSalaryStructure = {
  id: string;
  employeeId: string;
  deploymentId: string | null;
  scope: "employee" | "deployment";
  payType: ApiSalaryPayType;
  currency: string;
  basicAmount: number;
  lines: ApiSalaryStructureLine[];
  effectiveFrom: string | null;
  notes: string;
  isActive: boolean;
  payrollReady: boolean;
  totals: {
    basic: number;
    earnings: number;
    deductions: number;
    estimatedNet: number;
  };
  updatedAt: string;
};

export type ApiSalaryStructureListItem = {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  category: string;
  jobTitle: string | null;
  status: string;
  structureId: string | null;
  payType: ApiSalaryPayType | null;
  currency: string | null;
  basicAmount: number | null;
  lineCount: number;
  payrollReady: boolean;
  readinessLabel: string;
  updatedAt: string | null;
  linesPreview: string[];
};

export async function listSalaryStructures(params?: {
  search?: string;
  ready?: "all" | "ready" | "missing";
  category?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.ready && params.ready !== "all") query.set("ready", params.ready);
  if (params?.category) query.set("category", params.category);
  const suffix = query.toString() ? `?${query}` : "";
  return apiFetch<{
    items: ApiSalaryStructureListItem[];
    stats: {
      totalEmployees: number;
      ready: number;
      missing: number;
      withOverrides: number;
    };
  }>(
    `/payroll/structures${suffix}`,
    { method: "GET" },
    "Unable to load salary structures.",
  );
}

export async function getEmployeeSalaryStructure(employeeId: string) {
  return apiFetch<{
    employee: {
      id: string;
      employeeNumber: string;
      name: string;
      category: string;
      jobTitle: string | null;
      status: string;
    };
    structure: ApiSalaryStructure | null;
    suggested: {
      payType: ApiSalaryPayType;
      currency: string;
      components: Array<{
        id: string;
        code: string;
        name: string;
        kind: ApiPayComponentKind;
        calculation: ApiPayComponentCalculation;
        defaultAmount: number | null;
        percentage: number | null;
      }>;
    };
    deployments: Array<{
      id: string;
      clientName: string | null;
      jobTitle: string | null;
      status: string;
      salaryAmount: number | null;
      override: ApiSalaryStructure | null;
    }>;
  }>(
    `/payroll/structures/employees/${employeeId}`,
    { method: "GET" },
    "Unable to load employee salary structure.",
  );
}

export async function upsertEmployeeSalaryStructure(
  employeeId: string,
  payload: {
    payType: ApiSalaryPayType;
    currency?: string;
    basicAmount: number;
    lines: Array<{ componentId: string; amount: number }>;
    effectiveFrom?: string | null;
    notes?: string;
    isActive?: boolean;
  },
) {
  return apiFetch<ApiSalaryStructure>(
    `/payroll/structures/employees/${employeeId}`,
    { method: "PUT", body: JSON.stringify(payload) },
    "Unable to save salary structure.",
  );
}

export async function deleteEmployeeSalaryStructure(employeeId: string) {
  return apiFetch<{ employeeId: string; deleted: boolean }>(
    `/payroll/structures/employees/${employeeId}`,
    { method: "DELETE" },
    "Unable to delete salary structure.",
  );
}

export async function upsertDeploymentSalaryStructure(
  deploymentId: string,
  payload: {
    payType: ApiSalaryPayType;
    currency?: string;
    basicAmount: number;
    lines: Array<{ componentId: string; amount: number }>;
    effectiveFrom?: string | null;
    notes?: string;
    isActive?: boolean;
  },
) {
  return apiFetch<ApiSalaryStructure>(
    `/payroll/structures/deployments/${deploymentId}`,
    { method: "PUT", body: JSON.stringify(payload) },
    "Unable to save deployment salary override.",
  );
}

export async function deleteDeploymentSalaryStructure(deploymentId: string) {
  return apiFetch<{ deploymentId: string; deleted: boolean }>(
    `/payroll/structures/deployments/${deploymentId}`,
    { method: "DELETE" },
    "Unable to delete deployment salary override.",
  );
}

export type ApiPayrollPeriodStatus =
  | "draft"
  | "review"
  | "pending_approval"
  | "approved"
  | "locked";

export type ApiPayrollApprovalStep = {
  id: string;
  sortOrder: number;
  role: string;
  status: "completed" | "current" | "upcoming" | "rejected" | "skipped";
  actorUserId: string | null;
  actedAt: string | null;
  note: string | null;
};

export type ApiPayrollPeriod = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  population: string;
  clientId: string | null;
  locationId: string | null;
  currency: string;
  status: ApiPayrollPeriodStatus;
  employeeCount: number;
  includedCount: number;
  warningCount: number;
  totals: { gross: number; deductions: number; net: number };
  notes: string;
  workflowId?: string | null;
  assignedTo?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  lockedAt?: string | null;
  approvalSteps?: ApiPayrollApprovalStep[];
  generatedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiPayrollPayslip = {
  id: string;
  number: string;
  periodId: string;
  periodName: string | null;
  employeeId: string;
  employeeName: string;
  employeeNumber: string;
  currency: string;
  netPay: number;
  paymentStatus: "unpaid" | "partial" | "paid";
  createdAt: string;
  snapshot?: {
    company: {
      name: string;
      tradingName: string | null;
      logoUrl: string | null;
    };
    employee: {
      id: string;
      employeeNumber: string;
      name: string;
      jobTitle: string | null;
      category: string | null;
    };
    period: {
      id: string;
      name: string;
      startDate: string;
      endDate: string;
      currency: string;
    };
    lines: Array<{
      componentId: string | null;
      code: string;
      name: string;
      kind: "earning" | "deduction";
      amount: number;
      source: string;
    }>;
    totals: {
      basic: number;
      gross: number;
      deductions: number;
      net: number;
    };
    paymentStatus: "unpaid" | "partial" | "paid";
    attendanceSummary: {
      daysInPeriod: number;
      workDaysExpected: number;
      presentDays: number;
      lateDays: number;
      absentDays: number;
      leaveDays: number;
      dayOffDays: number;
      unpaidDays: number;
      overtimeHours: number;
      daysWithRecord: number;
    } | null;
    payType: ApiSalaryPayType | null;
  };
  period?: {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
    status: ApiPayrollPeriodStatus;
    lockedAt: string | null;
  } | null;
};

export type ApiPayrollRecord = {
  id: string;
  periodId: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  category: string | null;
  deploymentId: string | null;
  status: "included" | "excluded" | "skipped";
  payType: ApiSalaryPayType | null;
  currency: string;
  basicAmount: number;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  warningCount: number;
  warnings: string[];
  attendanceSummary: {
    daysInPeriod: number;
    workDaysExpected: number;
    presentDays: number;
    lateDays: number;
    absentDays: number;
    leaveDays: number;
    dayOffDays: number;
    unpaidDays: number;
    overtimeHours: number;
    daysWithRecord: number;
  } | null;
  adjustmentReason?: string;
  adjustedAt?: string | null;
  paymentStatus?: "unpaid" | "partial" | "paid";
  paidAt?: string | null;
  paymentNote?: string;
  lines?: Array<{
    componentId: string | null;
    code: string;
    name: string;
    kind: "earning" | "deduction";
    amount: number;
    source: string;
  }>;
  structureSnapshot?: {
    structureId: string | null;
    deploymentId: string | null;
    payType: ApiSalaryPayType;
    currency: string;
    basicAmount: number;
    lines: Array<{ componentId: string; amount: number }>;
  } | null;
};

export async function listPayrollPeriods(status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetch<{
    items: ApiPayrollPeriod[];
    stats: {
      total: number;
      draft: number;
      review: number;
      pendingApproval: number;
      approved: number;
      locked: number;
    };
  }>(
    `/payroll/periods${query}`,
    { method: "GET" },
    "Unable to load payroll periods.",
  );
}

export async function createPayrollPeriod(payload: {
  name: string;
  startDate: string;
  endDate: string;
  population?: "all" | "internal" | "outsourced";
  clientId?: string | null;
  locationId?: string | null;
  currency?: string;
  notes?: string;
}) {
  return apiFetch<ApiPayrollPeriod>(
    "/payroll/periods",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create payroll period.",
  );
}

export async function getPayrollPeriod(periodId: string) {
  return apiFetch<ApiPayrollPeriod>(
    `/payroll/periods/${periodId}`,
    { method: "GET" },
    "Unable to load payroll period.",
  );
}

export async function deletePayrollPeriod(periodId: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/payroll/periods/${periodId}`,
    { method: "DELETE" },
    "Unable to delete payroll period.",
  );
}

export async function generatePayrollPeriod(periodId: string) {
  return apiFetch<{
    period: ApiPayrollPeriod;
    generated: {
      employees: number;
      included: number;
      skipped: number;
      withWarnings: number;
    };
  }>(
    `/payroll/periods/${periodId}/generate`,
    { method: "POST" },
    "Unable to generate payroll period.",
  );
}

export async function listPayrollPeriodRecords(
  periodId: string,
  params?: { search?: string; warnings?: string },
) {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.warnings) query.set("warnings", params.warnings);
  const suffix = query.toString() ? `?${query}` : "";
  return apiFetch<{
    items: ApiPayrollRecord[];
    stats: {
      total: number;
      included: number;
      skipped: number;
      withWarnings: number;
    };
  }>(
    `/payroll/periods/${periodId}/records${suffix}`,
    { method: "GET" },
    "Unable to load payroll records.",
  );
}

export async function getPayrollPeriodRecord(
  periodId: string,
  recordId: string,
) {
  return apiFetch<ApiPayrollRecord>(
    `/payroll/periods/${periodId}/records/${recordId}`,
    { method: "GET" },
    "Unable to load payroll record.",
  );
}

export async function adjustPayrollPeriodRecord(
  periodId: string,
  recordId: string,
  payload: {
    lines: Array<{
      componentId?: string | null;
      code: string;
      name: string;
      kind: "earning" | "deduction";
      amount: number;
      source?: string;
    }>;
    reason: string;
  },
) {
  return apiFetch<{ record: ApiPayrollRecord; period: ApiPayrollPeriod }>(
    `/payroll/periods/${periodId}/records/${recordId}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to adjust payroll record.",
  );
}

export async function setPayrollPeriodRecordStatus(
  periodId: string,
  recordId: string,
  payload: { status: "included" | "excluded"; reason: string },
) {
  return apiFetch<{ record: ApiPayrollRecord; period: ApiPayrollPeriod }>(
    `/payroll/periods/${periodId}/records/${recordId}/status`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to update record status.",
  );
}

export async function recalculatePayrollPeriodRecord(
  periodId: string,
  recordId: string,
) {
  return apiFetch<{ record: ApiPayrollRecord; period: ApiPayrollPeriod }>(
    `/payroll/periods/${periodId}/records/${recordId}/recalculate`,
    { method: "POST" },
    "Unable to recalculate payroll record.",
  );
}

export async function getPayrollPeriodVariance(periodId: string) {
  return apiFetch<{
    period: ApiPayrollPeriod;
    previous: ApiPayrollPeriod | null;
    totals: {
      currentNet: number;
      previousNet: number | null;
      deltaNet: number | null;
      deltaPercent: number | null;
    };
    employees: Array<{
      employeeId: string;
      employeeName: string;
      employeeNumber: string;
      currentNet: number;
      previousNet: number | null;
      deltaNet: number | null;
    }>;
  }>(
    `/payroll/periods/${periodId}/variance`,
    { method: "GET" },
    "Unable to load payroll variance.",
  );
}

export async function listPayrollPeriodAudit(periodId: string) {
  return apiFetch<{
    items: Array<{
      id: string;
      action: string;
      title: string;
      detail: string;
      createdAt: string;
      actorName: string | null;
      metadata?: Record<string, unknown>;
    }>;
  }>(
    `/payroll/periods/${periodId}/audit`,
    { method: "GET" },
    "Unable to load payroll audit.",
  );
}

export async function submitPayrollPeriod(periodId: string) {
  return apiFetch<ApiPayrollPeriod>(
    `/payroll/periods/${periodId}/submit`,
    { method: "POST" },
    "Unable to submit payroll period.",
  );
}

export async function approvePayrollPeriod(
  periodId: string,
  payload?: { note?: string },
) {
  return apiFetch<ApiPayrollPeriod>(
    `/payroll/periods/${periodId}/approve`,
    { method: "POST", body: JSON.stringify(payload ?? {}) },
    "Unable to approve payroll period.",
  );
}

export async function rejectPayrollPeriod(
  periodId: string,
  payload: { note: string },
) {
  return apiFetch<ApiPayrollPeriod>(
    `/payroll/periods/${periodId}/reject`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to reject payroll period.",
  );
}

export async function updatePayrollRecordPayment(
  periodId: string,
  recordId: string,
  payload: {
    paymentStatus: "unpaid" | "partial" | "paid";
    paymentNote?: string;
  },
) {
  return apiFetch<{ record: ApiPayrollRecord; period: ApiPayrollPeriod }>(
    `/payroll/periods/${periodId}/records/${recordId}/payment`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update payment status.",
  );
}

export async function bulkUpdatePayrollPayments(
  periodId: string,
  payload: {
    recordIds: string[];
    paymentStatus: "unpaid" | "partial" | "paid";
    paymentNote?: string;
  },
) {
  return apiFetch<{
    updated: number;
    paymentStatus: string;
    period: ApiPayrollPeriod;
  }>(
    `/payroll/periods/${periodId}/payments/bulk`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to update payment statuses.",
  );
}

export async function lockPayrollPeriod(periodId: string) {
  return apiFetch<{ period: ApiPayrollPeriod; payslipsCreated: number }>(
    `/payroll/periods/${periodId}/lock`,
    { method: "POST" },
    "Unable to lock payroll period.",
  );
}

export async function generatePayrollPayslips(periodId: string) {
  return apiFetch<{
    period: ApiPayrollPeriod;
    created: number;
    skipped: number;
  }>(
    `/payroll/periods/${periodId}/payslips/generate`,
    { method: "POST" },
    "Unable to generate payslips.",
  );
}

export async function listPayrollPeriodPayslips(periodId: string) {
  return apiFetch<{
    items: ApiPayrollPayslip[];
    stats: { total: number; netTotal: number };
  }>(
    `/payroll/periods/${periodId}/payslips`,
    { method: "GET" },
    "Unable to load payslips.",
  );
}

export async function getPayrollPayslip(payslipId: string) {
  return apiFetch<ApiPayrollPayslip>(
    `/payroll/payslips/${payslipId}`,
    { method: "GET" },
    "Unable to load payslip.",
  );
}

export async function emailPayrollPeriodPayslips(periodId: string) {
  return apiFetch<{ queued: number; alreadySent: number; noEmail: number }>(
    `/payroll/periods/${periodId}/payslips/email`,
    { method: "POST" },
    "Unable to queue payslip emails.",
  );
}

export async function downloadPayrollPayslipPdf(
  payslipId: string,
  fileName?: string,
) {
  const response = await sessionFetch(`/payroll/payslips/${payslipId}/pdf`, {
    method: "GET",
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to download payslip PDF."));
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || `Payslip-${payslipId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function listMyPayslips() {
  return apiFetch<{ items: ApiPayrollPayslip[] }>(
    "/payroll/me/payslips",
    { method: "GET" },
    "Unable to load your payslips.",
  );
}

export async function getMyPayslip(payslipId: string) {
  return apiFetch<ApiPayrollPayslip>(
    `/payroll/me/payslips/${payslipId}`,
    { method: "GET" },
    "Unable to load payslip.",
  );
}
