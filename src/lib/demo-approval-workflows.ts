import type { ApiApprovalWorkflow } from "@/lib/api";

export type WorkflowStatus = "Active" | "Draft" | "Inactive";
export type WorkflowModule =
  | "Leave"
  | "Attendance"
  | "Payroll"
  | "Employee Requests"
  | "Expenses"
  | "Recruitment"
  | "Client Billing";

export type ApprovalStageRole =
  | "Requester"
  | "Client Supervisor"
  | "Line Manager"
  | "Company HR"
  | "Operations Manager"
  | "Payroll Officer"
  | "Finance Officer"
  | "Recruiter"
  | "Company Owner";

export type ApprovalWorkflowRecord = {
  id: string;
  name: string;
  module: WorkflowModule;
  description: string;
  status: WorkflowStatus;
  appliesTo: string;
  stages: ApprovalStageRole[];
  updatedAt: string;
};

export const workflowModuleOptions: WorkflowModule[] = [
  "Leave",
  "Attendance",
  "Payroll",
  "Employee Requests",
  "Expenses",
  "Recruitment",
  "Client Billing",
];

export const workflowStatusOptions: WorkflowStatus[] = [
  "Active",
  "Draft",
  "Inactive",
];

export const approvalStageRoleOptions: ApprovalStageRole[] = [
  "Requester",
  "Client Supervisor",
  "Line Manager",
  "Company HR",
  "Operations Manager",
  "Payroll Officer",
  "Finance Officer",
  "Recruiter",
  "Company Owner",
];

const MODULE_FROM_API: Record<string, WorkflowModule> = {
  leave: "Leave",
  attendance: "Attendance",
  payroll: "Payroll",
  employee_requests: "Employee Requests",
  expenses: "Expenses",
  recruitment: "Recruitment",
  client_billing: "Client Billing",
};

const MODULE_TO_API: Record<WorkflowModule, string> = {
  Leave: "leave",
  Attendance: "attendance",
  Payroll: "payroll",
  "Employee Requests": "employee_requests",
  Expenses: "expenses",
  Recruitment: "recruitment",
  "Client Billing": "client_billing",
};

const STATUS_FROM_API: Record<string, WorkflowStatus> = {
  active: "Active",
  draft: "Draft",
  inactive: "Inactive",
};

const STATUS_TO_API: Record<WorkflowStatus, string> = {
  Active: "active",
  Draft: "draft",
  Inactive: "inactive",
};

export function toApiWorkflowModule(module: WorkflowModule) {
  return MODULE_TO_API[module];
}

export function toApiWorkflowStatus(status: WorkflowStatus) {
  return STATUS_TO_API[status];
}

export function mapApiApprovalWorkflow(
  item: ApiApprovalWorkflow,
): ApprovalWorkflowRecord {
  return {
    id: item.id,
    name: item.name,
    module: MODULE_FROM_API[item.module] ?? "Employee Requests",
    description: item.description,
    status: STATUS_FROM_API[item.status] ?? "Draft",
    appliesTo: item.appliesTo,
    stages: item.stages as ApprovalStageRole[],
    updatedAt: new Date(item.updatedAt).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  };
}

export const demoApprovalWorkflows: ApprovalWorkflowRecord[] = [
  {
    id: "wf1",
    name: "Standard Leave Approval",
    module: "Leave",
    description:
      "Default leave request chain for outsourced and internal employees.",
    status: "Active",
    appliesTo: "All leave types",
    stages: ["Requester", "Client Supervisor", "Company HR"],
    updatedAt: "08 Dec 2026",
  },
  {
    id: "wf2",
    name: "Executive Leave Approval",
    module: "Leave",
    description: "Extended approval for senior staff leave above 10 days.",
    status: "Active",
    appliesTo: "Senior roles · 10+ days",
    stages: ["Requester", "Line Manager", "Company HR", "Company Owner"],
    updatedAt: "02 Dec 2026",
  },
  {
    id: "wf3",
    name: "Attendance Correction",
    module: "Attendance",
    description: "Review corrections submitted by supervisors or employees.",
    status: "Active",
    appliesTo: "Late / absence corrections",
    stages: ["Requester", "Client Supervisor", "Operations Manager"],
    updatedAt: "28 Nov 2026",
  },
  {
    id: "wf4",
    name: "Monthly Payroll Run",
    module: "Payroll",
    description: "Approve payroll before payslips are generated and locked.",
    status: "Active",
    appliesTo: "Monthly payroll cycles",
    stages: ["Payroll Officer", "Finance Officer", "Company Owner"],
    updatedAt: "15 Nov 2026",
  },
  {
    id: "wf5",
    name: "Expense Claims",
    module: "Expenses",
    description: "Approve reimbursable expenses raised by staff.",
    status: "Draft",
    appliesTo: "Staff expense claims",
    stages: ["Requester", "Line Manager", "Finance Officer"],
    updatedAt: "10 Dec 2026",
  },
  {
    id: "wf6",
    name: "Employee Document Requests",
    module: "Employee Requests",
    description: "Approve document and letter requests from employees.",
    status: "Active",
    appliesTo: "Letters & certificates",
    stages: ["Requester", "Company HR"],
    updatedAt: "20 Oct 2026",
  },
  {
    id: "wf7",
    name: "Offer Letter Approval",
    module: "Recruitment",
    description: "Sign-off before offer letters are issued to candidates.",
    status: "Inactive",
    appliesTo: "New hire offers",
    stages: ["Requester", "Recruiter", "Company HR", "Company Owner"],
    updatedAt: "05 Sep 2026",
  },
];
