export type ApiWorkflowModule =
  | "leave"
  | "attendance"
  | "payroll"
  | "employee_requests"
  | "expenses"
  | "recruitment"
  | "client_billing";

export type ApiWorkflowStatus = "active" | "draft" | "inactive";

export type ApiApprovalWorkflow = {
  id: string;
  name: string;
  module: ApiWorkflowModule;
  description: string;
  status: ApiWorkflowStatus;
  appliesTo: string;
  stages: string[];
  updatedAt: string;
};
