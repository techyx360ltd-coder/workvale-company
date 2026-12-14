import type {
  ApiLeaveBalance,
  ApiLeaveRequest,
  ApiLeaveSummary,
  ApiLeaveType,
  ApiUpcomingLeave,
} from "@/lib/api";
import type {
  ApprovalStepStatus,
  LeaveApprovalStep,
  LeaveBalanceSummary,
  LeaveInformationRequest,
  LeaveRequest,
  LeaveRequestStatus,
  LeaveType,
  UpcomingLeave,
} from "@/lib/demo-leave";

const ACCENTS = [
  "#08bb1e",
  "#2857FF",
  "#d4921a",
  "#1f9e8f",
  "#e11d48",
  "#7c3aed",
  "#0ea5e9",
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

const STATUS_FROM_API: Record<string, LeaveRequestStatus> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const STATUS_TO_API: Record<LeaveRequestStatus, string> = {
  Pending: "pending",
  Approved: "approved",
  Rejected: "rejected",
  Cancelled: "cancelled",
};

export function toApiLeaveStatus(status: LeaveRequestStatus) {
  return STATUS_TO_API[status];
}

export function mapApiApprovalStep(
  step: ApiLeaveRequest["approvalSteps"][number],
): LeaveApprovalStep {
  return {
    id: step.id,
    role: step.role,
    status: step.status as ApprovalStepStatus,
    actor: step.actor,
    actedAt: step.actedAt,
    note: step.note,
  };
}

export function mapApiLeaveRequest(item: ApiLeaveRequest): LeaveRequest {
  return {
    id: item.id,
    reference: item.reference,
    employeeId: item.employeeId,
    employeeUserId: item.employeeUserId,
    employeeNumber: item.employeeNumber,
    employeeName: item.employeeName,
    initials: initialsForName(item.employeeName),
    accent: accentForId(item.employeeId),
    jobTitle: item.jobTitle,
    department: item.department,
    workLocation: item.workLocation,
    clientCompany: item.clientCompany,
    leaveType: item.leaveType as LeaveType,
    startDateIso: item.startDate,
    endDateIso: item.endDate,
    startLabel: item.startLabel,
    endLabel: item.endLabel,
    businessDays: item.businessDays,
    status: STATUS_FROM_API[item.status] ?? "Pending",
    submittedAt: item.submittedAt,
    submittedLabel: item.submittedLabel,
    reason: item.reason,
    handoverTo: item.handoverTo,
    approvalSteps: item.approvalSteps.map(mapApiApprovalStep),
    informationRequests: (item.informationRequests ?? []).map(
      (row): LeaveInformationRequest => ({
        id: row.id,
        sentAt: row.sentAt,
        sentAtLabel: row.sentAtLabel,
        message: row.message,
        sentBy: row.sentBy,
        conversationId: row.conversationId,
      }),
    ),
  };
}

export function mapApiLeaveBalance(item: ApiLeaveBalance): LeaveBalanceSummary {
  return {
    id: item.id,
    employeeId: item.employeeId,
    employeeNumber: item.employeeNumber,
    employeeName: item.employeeName,
    initials: initialsForName(item.employeeName),
    accent: accentForId(item.employeeId),
    department: item.department,
    clientCompany: item.clientCompany,
    year: item.year,
    annualEntitled: item.annualEntitled,
    annualUsed: item.annualUsed,
    annualPending: item.annualPending,
    sickEntitled: item.sickEntitled,
    sickUsed: item.sickUsed,
    casualEntitled: item.casualEntitled,
    casualUsed: item.casualUsed,
  };
}

export function mapApiUpcomingLeave(item: ApiUpcomingLeave): UpcomingLeave {
  return {
    id: item.id,
    requestId: item.requestId,
    employeeName: item.employeeName,
    initials: initialsForName(item.employeeName),
    accent: accentForId(item.requestId),
    leaveType: item.leaveType as LeaveType,
    startLabel: item.startLabel,
    endLabel: item.endLabel,
    businessDays: item.businessDays,
    clientCompany: item.clientCompany,
    workLocation: item.workLocation,
  };
}

export type LeaveSummaryStats = {
  pending: number;
  awaitingHr: number;
  approvedMonth: number;
  onLeaveNow: number;
  upcoming: number;
};

export function mapApiLeaveSummary(item: ApiLeaveSummary): LeaveSummaryStats {
  return {
    pending: item.pending,
    awaitingHr: item.awaitingHr,
    approvedMonth: item.approvedMonth,
    onLeaveNow: item.onLeaveToday,
    upcoming: item.upcoming,
  };
}

export type LeaveTypeOption = { id: string; name: string };

export function mapApiLeaveTypes(items: ApiLeaveType[]): LeaveTypeOption[] {
  return items.map((row) => ({ id: row.id, name: row.name }));
}