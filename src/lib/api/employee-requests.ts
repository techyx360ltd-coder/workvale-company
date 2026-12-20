import { apiFetch } from "./client";
import type { ApiApprovalWorkflow, ApiWorkflowModule, ApiWorkflowStatus } from "./approval-workflows";

export type ApiEmployeeRequestStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "rejected"
  | "cancelled";

export type ApiEmployeeRequestPriority = "low" | "normal" | "high";

export type ApiEmployeeRequestStep = {
  id: string;
  role: string;
  status: string;
  actor: string | null;
  actedAt: string | null;
  note: string | null;
};

export type ApiEmployeeRequest = {
  id: string;
  reference: string;
  employeeId: string;
  employeeUserId: string | null;
  employeeNumber: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientCompany: string | null;
  type: string;
  subject: string;
  details: string;
  status: ApiEmployeeRequestStatus;
  priority: ApiEmployeeRequestPriority;
  submittedAt: string;
  submittedLabel: string;
  neededByLabel: string | null;
  assignedTo: string | null;
  notes: string | null;
  workflowName: string;
  approvalSteps: ApiEmployeeRequestStep[];
};

export type ApiEmployeeRequestSummary = {
  pending: number;
  inProgress: number;
  completedMonth: number;
  high: number;
  open: number;
};

export async function listApprovalWorkflows() {
  return apiFetch<{ items: ApiApprovalWorkflow[] }>(
    "/approval-workflows",
    { method: "GET" },
    "Unable to load approval workflows.",
  );
}

export async function createApprovalWorkflow(payload: {
  name: string;
  module: ApiWorkflowModule;
  description: string;
  appliesTo: string;
  stages: string[];
}) {
  return apiFetch<ApiApprovalWorkflow>(
    "/approval-workflows",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create workflow.",
  );
}

export async function patchApprovalWorkflow(
  id: string,
  payload: Partial<{
    name: string;
    description: string;
    appliesTo: string;
    stages: string[];
    status: ApiWorkflowStatus;
    module: ApiWorkflowModule;
  }>,
) {
  return apiFetch<ApiApprovalWorkflow>(
    `/approval-workflows/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update workflow.",
  );
}

export async function deleteApprovalWorkflow(id: string) {
  return apiFetch<{ id: string }>(
    `/approval-workflows/${id}`,
    { method: "DELETE" },
    "Unable to delete workflow.",
  );
}

export async function getEmployeeRequestSummary() {
  return apiFetch<ApiEmployeeRequestSummary>(
    "/employee-requests/summary",
    { method: "GET" },
    "Unable to load request summary.",
  );
}

export async function listEmployeeRequests(params?: {
  status?: ApiEmployeeRequestStatus;
  type?: string;
  priority?: ApiEmployeeRequestPriority;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.type) query.set("type", params.type);
  if (params?.priority) query.set("priority", params.priority);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ items: ApiEmployeeRequest[] }>(
    `/employee-requests${suffix}`,
    { method: "GET" },
    "Unable to load employee requests.",
  );
}

export async function postEmployeeRequestDecision(
  id: string,
  payload: { decision: "approve" | "reject"; note?: string },
) {
  return apiFetch<ApiEmployeeRequest>(
    `/employee-requests/${id}/decisions`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to update employee request.",
  );
}
