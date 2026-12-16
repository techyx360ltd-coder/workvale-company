import type { ApiEmployeeRequest } from "@/lib/api";

export type EmployeeRequestStatus =
  | "Pending"
  | "In progress"
  | "Completed"
  | "Rejected"
  | "Cancelled";

export type EmployeeRequestType =
  | "Employment letter"
  | "Salary certificate"
  | "Address change"
  | "Bank details update"
  | "ID / document copy"
  | "Shift swap"
  | "Equipment"
  | "Other";

export type EmployeeRequestPriority = "Low" | "Normal" | "High";

export type EmployeeRequestStep = {
  id: string;
  role: string;
  status: "completed" | "current" | "upcoming" | "rejected" | "skipped";
  actor: string | null;
  actedAt: string | null;
  note: string | null;
};

export type EmployeeRequestRecord = {
  id: string;
  reference: string;
  employeeId: string;
  employeeUserId: string | null;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  accent: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientCompany: string | null;
  type: EmployeeRequestType;
  subject: string;
  details: string;
  status: EmployeeRequestStatus;
  priority: EmployeeRequestPriority;
  submittedLabel: string;
  submittedAt: string;
  neededByLabel: string | null;
  assignedTo: string | null;
  notes: string | null;
  workflowName?: string;
  approvalSteps?: EmployeeRequestStep[];
};

export const employeeRequestTypeOptions: EmployeeRequestType[] = [
  "Employment letter",
  "Salary certificate",
  "Address change",
  "Bank details update",
  "ID / document copy",
  "Shift swap",
  "Equipment",
  "Other",
];

export const employeeRequestStatusOptions: EmployeeRequestStatus[] = [
  "Pending",
  "In progress",
  "Completed",
  "Rejected",
  "Cancelled",
];

export const employeeRequestPriorityOptions: EmployeeRequestPriority[] = [
  "Low",
  "Normal",
  "High",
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

const STATUS_FROM_API: Record<string, EmployeeRequestStatus> = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const PRIORITY_FROM_API: Record<string, EmployeeRequestPriority> = {
  low: "Low",
  normal: "Normal",
  high: "High",
};

export function toApiEmployeeRequestStatus(status: EmployeeRequestStatus) {
  const map: Record<EmployeeRequestStatus, string> = {
    Pending: "pending",
    "In progress": "in_progress",
    Completed: "completed",
    Rejected: "rejected",
    Cancelled: "cancelled",
  };
  return map[status];
}

export function toApiEmployeeRequestPriority(
  priority: EmployeeRequestPriority,
) {
  const map: Record<EmployeeRequestPriority, string> = {
    Low: "low",
    Normal: "normal",
    High: "high",
  };
  return map[priority];
}

export function mapApiEmployeeRequest(
  item: ApiEmployeeRequest,
): EmployeeRequestRecord {
  return {
    id: item.id,
    reference: item.reference,
    employeeId: item.employeeId,
    employeeUserId: item.employeeUserId ?? null,
    employeeNumber: item.employeeNumber,
    employeeName: item.employeeName,
    initials: initialsForName(item.employeeName),
    accent: accentForId(item.employeeId),
    jobTitle: item.jobTitle,
    department: item.department,
    workLocation: item.workLocation,
    clientCompany: item.clientCompany,
    type: item.type as EmployeeRequestType,
    subject: item.subject,
    details: item.details,
    status: STATUS_FROM_API[item.status] ?? "Pending",
    priority: PRIORITY_FROM_API[item.priority] ?? "Normal",
    submittedLabel: item.submittedLabel,
    submittedAt: item.submittedAt,
    neededByLabel: item.neededByLabel,
    assignedTo: item.assignedTo,
    notes: item.notes,
    workflowName: item.workflowName,
    approvalSteps: item.approvalSteps.map((step) => ({
      id: step.id,
      role: step.role,
      status: step.status as EmployeeRequestStep["status"],
      actor: step.actor,
      actedAt: step.actedAt,
      note: step.note,
    })),
  };
}

export const demoEmployeeRequests: EmployeeRequestRecord[] = [
  {
    id: "er1",
    reference: "ER-2026-0084",
    employeeUserId: null,
    employeeId: "e4",
    employeeNumber: "EMP-00415",
    employeeName: "Ngozi Okeke",
    initials: "NO",
    accent: "#d4921a",
    jobTitle: "Retail Associate",
    department: "Retail Ops",
    workLocation: "Lekki Mall",
    clientCompany: "Summit Retail Group",
    type: "Employment letter",
    subject: "Letter confirming employment for visa",
    details:
      "Need a signed employment confirmation letter stating role, start date, and work location for a visa application.",
    status: "Pending",
    priority: "High",
    submittedLabel: "12 Dec 2026",
    submittedAt: "2026-12-12T09:20:00Z",
    neededByLabel: "18 Dec 2026",
    assignedTo: "Ada Obi",
    notes: "Passport copy attached in employee documents.",
  },
  {
    id: "er2",
    reference: "ER-2026-0081",
    employeeUserId: null,
    employeeId: "e3",
    employeeNumber: "EMP-00414",
    employeeName: "Ibrahim Musa",
    initials: "IM",
    accent: "#2857FF",
    jobTitle: "Security Officer",
    department: "Security",
    workLocation: "Apapa Depot",
    clientCompany: "Harbor Logistics Ltd",
    type: "Bank details update",
    subject: "Change payroll account",
    details:
      "Switch salary payment to a new GTBank account. Account name matches legal name on file.",
    status: "In progress",
    priority: "Normal",
    submittedLabel: "10 Dec 2026",
    submittedAt: "2026-12-10T14:05:00Z",
    neededByLabel: "31 Dec 2026",
    assignedTo: "Payroll Officer",
    notes: "Awaiting bank confirmation document.",
  },
  {
    id: "er3",
    reference: "ER-2026-0079",
    employeeUserId: null,
    employeeId: "e2",
    employeeNumber: "EMP-00413",
    employeeName: "Chioma Eze",
    initials: "CE",
    accent: "#08bb1e",
    jobTitle: "Facility Officer",
    department: "Facilities",
    workLocation: "Victoria Island Site",
    clientCompany: "BrightPath Facilities",
    type: "Address change",
    subject: "Update residential address",
    details:
      "Moved to Yaba. Please update emergency contact address and next of kin form.",
    status: "Completed",
    priority: "Low",
    submittedLabel: "04 Dec 2026",
    submittedAt: "2026-12-04T11:40:00Z",
    neededByLabel: null,
    assignedTo: "Ada Obi",
    notes: "HRIS profile updated.",
  },
  {
    id: "er4",
    reference: "ER-2026-0076",
    employeeUserId: null,
    employeeId: "e5",
    employeeNumber: "EMP-00416",
    employeeName: "Samuel Adeyemi",
    initials: "SA",
    accent: "#1f9e8f",
    jobTitle: "Cleaner",
    department: "Housekeeping",
    workLocation: "Ikeja Clinic",
    clientCompany: "Cedar Health Services",
    type: "Shift swap",
    subject: "Swap 20 Dec night shift",
    details:
      "Request to swap 20 Dec night shift with Fatima Bello, who has already agreed.",
    status: "Pending",
    priority: "Normal",
    submittedLabel: "11 Dec 2026",
    submittedAt: "2026-12-11T16:12:00Z",
    neededByLabel: "20 Dec 2026",
    assignedTo: "Fatima Bello",
    notes: null,
  },
  {
    id: "er5",
    reference: "ER-2026-0072",
    employeeUserId: null,
    employeeId: "e1",
    employeeNumber: "EMP-00412",
    employeeName: "Amina Yusuf",
    initials: "AY",
    accent: "#e11d48",
    jobTitle: "Operations Coordinator",
    department: "Operations",
    workLocation: "Head Office",
    clientCompany: null,
    type: "Salary certificate",
    subject: "Certificate for mortgage application",
    details:
      "Bank requires a salary certificate covering the last 6 months of earnings.",
    status: "Completed",
    priority: "High",
    submittedLabel: "28 Nov 2026",
    submittedAt: "2026-11-28T08:00:00Z",
    neededByLabel: "05 Dec 2026",
    assignedTo: "Ada Obi",
    notes: "PDF issued and emailed to employee.",
  },
  {
    id: "er6",
    reference: "ER-2026-0083",
    employeeUserId: null,
    employeeId: "e6",
    employeeNumber: "EMP-00417",
    employeeName: "Fatima Bello",
    initials: "FB",
    accent: "#7c3aed",
    jobTitle: "Housekeeping Lead",
    department: "Housekeeping",
    workLocation: "Ikeja Clinic",
    clientCompany: "Cedar Health Services",
    type: "Equipment",
    subject: "Replacement uniform set",
    details: "Current uniforms worn out after 18 months on clinic rotation.",
    status: "Rejected",
    priority: "Low",
    submittedLabel: "09 Dec 2026",
    submittedAt: "2026-12-09T10:30:00Z",
    neededByLabel: null,
    assignedTo: "Operations Manager",
    notes: "Next issue cycle is January; request again then.",
  },
  {
    id: "er7",
    reference: "ER-2026-0068",
    employeeUserId: null,
    employeeId: "e8",
    employeeNumber: "EMP-00419",
    employeeName: "Ada Obi",
    initials: "AO",
    accent: "#64748b",
    jobTitle: "HR Manager",
    department: "Human Resources",
    workLocation: "Head Office",
    clientCompany: null,
    type: "ID / document copy",
    subject: "Certified copy of employment contract",
    details: "Need a certified copy of the 2024 contract addendum.",
    status: "Cancelled",
    priority: "Low",
    submittedLabel: "20 Nov 2026",
    submittedAt: "2026-11-20T13:15:00Z",
    neededByLabel: null,
    assignedTo: null,
    notes: "Withdrawn — original located in personnel file.",
  },
];
