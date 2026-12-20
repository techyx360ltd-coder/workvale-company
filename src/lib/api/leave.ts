import { apiFetch } from "./client";

export type ApiLeaveRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled";

export type ApiLeaveApprovalStep = {
  id: string;
  role: string;
  status: string;
  actor: string | null;
  actedAt: string | null;
  note: string | null;
};

export type ApiLeaveInformationRequest = {
  id: string;
  sentAt: string;
  sentAtLabel: string;
  message: string;
  sentBy: string;
  conversationId: string | null;
};

export type ApiLeaveRequest = {
  id: string;
  reference: string;
  employeeId: string;
  employeeUserId: string | null;
  employeeNumber: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientCompany: string | null;
  leaveType: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  startLabel: string;
  endLabel: string;
  businessDays: number;
  status: ApiLeaveRequestStatus;
  submittedAt: string;
  submittedLabel: string;
  reason: string;
  handoverTo: string | null;
  approvalSteps: ApiLeaveApprovalStep[];
  informationRequests?: ApiLeaveInformationRequest[];
};

export type ApiLeaveBalance = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  department: string;
  clientId: string | null;
  clientCompany: string | null;
  year: number;
  annualEntitled: number;
  annualUsed: number;
  annualPending: number;
  sickEntitled: number;
  sickUsed: number;
  casualEntitled: number;
  casualUsed: number;
};

export type ApiUpcomingLeave = {
  id: string;
  requestId: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  startLabel: string;
  endLabel: string;
  businessDays: number;
  clientCompany: string | null;
  workLocation: string;
};

export type ApiLeaveSummary = {
  pending: number;
  awaitingHr: number;
  approvedMonth: number;
  onLeaveToday: number;
  upcoming: number;
};

export type ApiLeaveType = {
  id: string;
  code: string;
  name: string;
  defaultEntitlement: number;
};

export async function getLeaveSummary() {
  return apiFetch<ApiLeaveSummary>(
    "/leave/summary",
    { method: "GET" },
    "Unable to load leave summary.",
  );
}

export async function listLeaveTypes() {
  return apiFetch<{ items: ApiLeaveType[] }>(
    "/leave/types",
    { method: "GET" },
    "Unable to load leave types.",
  );
}

export async function listLeaveRequests(params?: {
  status?: ApiLeaveRequestStatus;
  leaveTypeId?: string;
  clientId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.leaveTypeId) query.set("leaveTypeId", params.leaveTypeId);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ items: ApiLeaveRequest[] }>(
    `/leave/requests${suffix}`,
    { method: "GET" },
    "Unable to load leave requests.",
  );
}

export async function getLeaveRequest(id: string) {
  return apiFetch<ApiLeaveRequest>(
    `/leave/requests/${id}`,
    { method: "GET" },
    "Unable to load leave request.",
  );
}

export async function postLeaveRequestDecision(
  id: string,
  payload: { decision: "approve" | "reject"; note?: string },
) {
  return apiFetch<ApiLeaveRequest>(
    `/leave/requests/${id}/decisions`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to update leave request.",
  );
}

export async function postLeaveInformationRequest(
  id: string,
  payload: { message: string; conversationId?: string },
) {
  return apiFetch<ApiLeaveRequest>(
    `/leave/requests/${id}/information-requests`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to log information request.",
  );
}

export async function listLeaveBalances(params?: {
  year?: number;
  clientId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.year) query.set("year", String(params.year));
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ items: ApiLeaveBalance[] }>(
    `/leave/balances${suffix}`,
    { method: "GET" },
    "Unable to load leave balances.",
  );
}

export async function patchLeaveBalance(id: string, entitled: number) {
  return apiFetch<ApiLeaveBalance>(
    `/leave/balances/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify({ entitled }),
    },
    "Unable to adjust leave balance.",
  );
}

export async function listLeaveUpcoming() {
  return apiFetch<{ items: ApiUpcomingLeave[] }>(
    "/leave/upcoming",
    { method: "GET" },
    "Unable to load upcoming leave.",
  );
}
