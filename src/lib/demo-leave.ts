import { leaveTypeOptions } from "@/lib/company-settings";

export type LeaveType = (typeof leaveTypeOptions)[number];

export type LeaveRequestStatus =
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Cancelled";

export type ApprovalStepStatus =
  | "completed"
  | "current"
  | "upcoming"
  | "rejected"
  | "skipped";

export type LeaveApprovalStep = {
  id: string;
  role: string;
  status: ApprovalStepStatus;
  actor: string | null;
  actedAt: string | null;
  note: string | null;
};

export type LeaveInformationRequest = {
  id: string;
  sentAt: string;
  sentAtLabel: string;
  message: string;
  sentBy: string;
  conversationId: string | null;
};

export type LeaveRequest = {
  id: string;
  reference: string;
  employeeId: string;
  employeeUserId?: string | null;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  accent: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientCompany: string | null;
  leaveType: LeaveType;
  startDateIso: string;
  endDateIso: string;
  startLabel: string;
  endLabel: string;
  businessDays: number;
  status: LeaveRequestStatus;
  submittedAt: string;
  submittedLabel: string;
  reason: string;
  handoverTo: string | null;
  approvalSteps: LeaveApprovalStep[];
  informationRequests?: LeaveInformationRequest[];
};

export type LeaveBalanceSummary = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  accent: string;
  department: string;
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

export type UpcomingLeave = {
  id: string;
  requestId: string;
  employeeName: string;
  initials: string;
  accent: string;
  leaveType: LeaveType;
  startLabel: string;
  endLabel: string;
  businessDays: number;
  clientCompany: string | null;
  workLocation: string;
};

export type LeaveManagementTab = "requests" | "balances" | "upcoming";

export const leaveManagementTabs: { id: LeaveManagementTab; label: string }[] =
  [
    { id: "requests", label: "Leave requests" },
    { id: "balances", label: "Balances" },
    { id: "upcoming", label: "Upcoming absences" },
  ];

export const leaveRequestStatusOptions: LeaveRequestStatus[] = [
  "Pending",
  "Approved",
  "Rejected",
  "Cancelled",
];

export const demoLeaveRequests: LeaveRequest[] = [
  {
    id: "lv1",
    reference: "LV-2026-0142",
    employeeId: "e4",
    employeeNumber: "EMP-00415",
    employeeName: "Ngozi Okeke",
    initials: "NO",
    accent: "#d4921a",
    jobTitle: "Retail Associate",
    department: "Retail Ops",
    workLocation: "Lekki Mall",
    clientCompany: "Summit Retail Group",
    leaveType: "Annual Leave",
    startDateIso: "2026-12-10",
    endDateIso: "2026-12-14",
    startLabel: "10 Dec 2026",
    endLabel: "14 Dec 2026",
    businessDays: 3,
    status: "Approved",
    submittedAt: "2026-12-02T09:12:00Z",
    submittedLabel: "02 Dec 2026",
    reason: "Year-end travel and family time.",
    handoverTo: "Ada Obi",
    approvalSteps: [
      {
        id: "s1",
        role: "Employee",
        status: "completed",
        actor: "Ngozi Okeke",
        actedAt: "02 Dec 2026",
        note: null,
      },
      {
        id: "s2",
        role: "Client Supervisor",
        status: "completed",
        actor: "James Okonkwo",
        actedAt: "03 Dec 2026",
        note: "Coverage arranged for mall shifts.",
      },
      {
        id: "s3",
        role: "Company HR",
        status: "completed",
        actor: "Ada Obi",
        actedAt: "03 Dec 2026",
        note: "Balance sufficient.",
      },
    ],
  },
  {
    id: "lv2",
    reference: "LV-2026-0156",
    employeeId: "e3",
    employeeNumber: "EMP-00414",
    employeeName: "Ibrahim Musa",
    initials: "IM",
    accent: "#2857FF",
    jobTitle: "Security Officer",
    department: "Security",
    workLocation: "Apapa Depot",
    clientCompany: "Harbor Logistics Ltd",
    leaveType: "Sick Leave",
    startDateIso: "2026-12-15",
    endDateIso: "2026-12-16",
    startLabel: "15 Dec 2026",
    endLabel: "16 Dec 2026",
    businessDays: 2,
    status: "Pending",
    submittedAt: "2026-12-13T07:40:00Z",
    submittedLabel: "13 Dec 2026",
    reason: "Medical follow-up and rest per clinic note.",
    handoverTo: "Tunde Balogun",
    approvalSteps: [
      {
        id: "s1",
        role: "Employee",
        status: "completed",
        actor: "Ibrahim Musa",
        actedAt: "13 Dec 2026",
        note: null,
      },
      {
        id: "s2",
        role: "Client Supervisor",
        status: "completed",
        actor: "Tunde Balogun",
        actedAt: "13 Dec 2026",
        note: "Approved with medical document attached.",
      },
      {
        id: "s3",
        role: "Company HR",
        status: "current",
        actor: null,
        actedAt: null,
        note: null,
      },
    ],
  },
  {
    id: "lv3",
    reference: "LV-2026-0158",
    employeeId: "e6",
    employeeNumber: "EMP-00417",
    employeeName: "Fatima Bello",
    initials: "FB",
    accent: "#7c3aed",
    jobTitle: "Housekeeping Lead",
    department: "Housekeeping",
    workLocation: "Ikeja Clinic",
    clientCompany: "Cedar Health Services",
    leaveType: "Maternity Leave",
    startDateIso: "2027-01-06",
    endDateIso: "2027-04-04",
    startLabel: "06 Jan 2027",
    endLabel: "04 Apr 2027",
    businessDays: 65,
    status: "Pending",
    submittedAt: "2026-12-11T14:05:00Z",
    submittedLabel: "11 Dec 2026",
    reason: "Expected delivery date confirmed by doctor.",
    handoverTo: "Samuel Adeyemi",
    approvalSteps: [
      {
        id: "s1",
        role: "Employee",
        status: "completed",
        actor: "Fatima Bello",
        actedAt: "11 Dec 2026",
        note: null,
      },
      {
        id: "s2",
        role: "Client Supervisor",
        status: "current",
        actor: null,
        actedAt: null,
        note: null,
      },
      {
        id: "s3",
        role: "Company HR",
        status: "upcoming",
        actor: null,
        actedAt: null,
        note: null,
      },
    ],
  },
  {
    id: "lv4",
    reference: "LV-2026-0151",
    employeeId: "e2",
    employeeNumber: "EMP-00413",
    employeeName: "Chioma Eze",
    initials: "CE",
    accent: "#08bb1e",
    jobTitle: "Facility Officer",
    department: "Facilities",
    workLocation: "Victoria Island Site",
    clientCompany: "BrightPath Facilities",
    leaveType: "Casual Leave",
    startDateIso: "2026-12-20",
    endDateIso: "2026-12-20",
    startLabel: "20 Dec 2026",
    endLabel: "20 Dec 2026",
    businessDays: 1,
    status: "Pending",
    submittedAt: "2026-12-12T16:22:00Z",
    submittedLabel: "12 Dec 2026",
    reason: "Personal errand — single day.",
    handoverTo: "Operations desk",
    approvalSteps: [
      {
        id: "s1",
        role: "Employee",
        status: "completed",
        actor: "Chioma Eze",
        actedAt: "12 Dec 2026",
        note: null,
      },
      {
        id: "s2",
        role: "Client Supervisor",
        status: "current",
        actor: null,
        actedAt: null,
        note: null,
      },
      {
        id: "s3",
        role: "Company HR",
        status: "upcoming",
        actor: null,
        actedAt: null,
        note: null,
      },
    ],
  },
  {
    id: "lv5",
    reference: "LV-2026-0148",
    employeeId: "e5",
    employeeNumber: "EMP-00416",
    employeeName: "Samuel Adeyemi",
    initials: "SA",
    accent: "#1f9e8f",
    jobTitle: "Cleaner",
    department: "Housekeeping",
    workLocation: "Ikeja Clinic",
    clientCompany: "Cedar Health Services",
    leaveType: "Annual Leave",
    startDateIso: "2026-12-23",
    endDateIso: "2026-12-31",
    startLabel: "23 Dec 2026",
    endLabel: "31 Dec 2026",
    businessDays: 5,
    status: "Approved",
    submittedAt: "2026-11-28T11:00:00Z",
    submittedLabel: "28 Nov 2026",
    reason: "Holiday period with family up-country.",
    handoverTo: "Fatima Bello",
    approvalSteps: [
      {
        id: "s1",
        role: "Employee",
        status: "completed",
        actor: "Samuel Adeyemi",
        actedAt: "28 Nov 2026",
        note: null,
      },
      {
        id: "s2",
        role: "Client Supervisor",
        status: "completed",
        actor: "Fatima Bello",
        actedAt: "29 Nov 2026",
        note: "Roster adjusted for clinic coverage.",
      },
      {
        id: "s3",
        role: "Company HR",
        status: "completed",
        actor: "Ada Obi",
        actedAt: "29 Nov 2026",
        note: null,
      },
    ],
  },
  {
    id: "lv6",
    reference: "LV-2026-0139",
    employeeId: "e1",
    employeeNumber: "EMP-00412",
    employeeName: "Amina Yusuf",
    initials: "AY",
    accent: "#e11d48",
    jobTitle: "Operations Coordinator",
    department: "Operations",
    workLocation: "Head Office",
    clientCompany: null,
    leaveType: "Annual Leave",
    startDateIso: "2026-11-18",
    endDateIso: "2026-11-22",
    startLabel: "18 Nov 2026",
    endLabel: "22 Nov 2026",
    businessDays: 3,
    status: "Approved",
    submittedAt: "2026-11-05T08:30:00Z",
    submittedLabel: "05 Nov 2026",
    reason: "Training conference and travel buffer.",
    handoverTo: "HR shared inbox",
    approvalSteps: [
      {
        id: "s1",
        role: "Employee",
        status: "completed",
        actor: "Amina Yusuf",
        actedAt: "05 Nov 2026",
        note: null,
      },
      {
        id: "s2",
        role: "Line Manager",
        status: "completed",
        actor: "Kunle Adebayo",
        actedAt: "06 Nov 2026",
        note: null,
      },
      {
        id: "s3",
        role: "Company HR",
        status: "completed",
        actor: "Ada Obi",
        actedAt: "06 Nov 2026",
        note: null,
      },
    ],
  },
  {
    id: "lv7",
    reference: "LV-2026-0154",
    employeeId: "e7",
    employeeNumber: "EMP-00418",
    employeeName: "Tunde Balogun",
    initials: "TB",
    accent: "#0ea5e9",
    jobTitle: "Site Supervisor",
    department: "Security",
    workLocation: "Apapa Depot",
    clientCompany: "Harbor Logistics Ltd",
    leaveType: "Unpaid Leave",
    startDateIso: "2026-12-18",
    endDateIso: "2026-12-19",
    startLabel: "18 Dec 2026",
    endLabel: "19 Dec 2026",
    businessDays: 2,
    status: "Rejected",
    submittedAt: "2026-12-09T10:15:00Z",
    submittedLabel: "09 Dec 2026",
    reason: "Family obligation — requested unpaid days.",
    handoverTo: "Ibrahim Musa",
    approvalSteps: [
      {
        id: "s1",
        role: "Employee",
        status: "completed",
        actor: "Tunde Balogun",
        actedAt: "09 Dec 2026",
        note: null,
      },
      {
        id: "s2",
        role: "Client Supervisor",
        status: "completed",
        actor: "Harbor Logistics PM",
        actedAt: "10 Dec 2026",
        note: "Peak season — cannot release supervisor.",
      },
      {
        id: "s3",
        role: "Company HR",
        status: "rejected",
        actor: "Ada Obi",
        actedAt: "10 Dec 2026",
        note: "Rejected after client pushback on coverage.",
      },
    ],
  },
  {
    id: "lv8",
    reference: "LV-2026-0157",
    employeeId: "e8",
    employeeNumber: "EMP-00419",
    employeeName: "Ada Obi",
    initials: "AO",
    accent: "#64748b",
    jobTitle: "HR Manager",
    department: "Human Resources",
    workLocation: "Head Office",
    clientCompany: null,
    leaveType: "Annual Leave",
    startDateIso: "2026-12-22",
    endDateIso: "2026-12-24",
    startLabel: "22 Dec 2026",
    endLabel: "24 Dec 2026",
    businessDays: 2,
    status: "Cancelled",
    submittedAt: "2026-12-08T13:00:00Z",
    submittedLabel: "08 Dec 2026",
    reason: "Year-end payroll close — postponing leave.",
    handoverTo: "Company Owner",
    approvalSteps: [
      {
        id: "s1",
        role: "Employee",
        status: "completed",
        actor: "Ada Obi",
        actedAt: "08 Dec 2026",
        note: "Withdrawn before final approval.",
      },
      {
        id: "s2",
        role: "Company Owner",
        status: "skipped",
        actor: null,
        actedAt: null,
        note: null,
      },
    ],
  },
];

export const demoLeaveBalances: LeaveBalanceSummary[] = [
  {
    id: "bal1",
    employeeId: "e4",
    employeeNumber: "EMP-00415",
    employeeName: "Ngozi Okeke",
    initials: "NO",
    accent: "#d4921a",
    department: "Retail Ops",
    clientCompany: "Summit Retail Group",
    year: 2026,
    annualEntitled: 15,
    annualUsed: 3,
    annualPending: 0,
    sickEntitled: 10,
    sickUsed: 1,
    casualEntitled: 5,
    casualUsed: 2,
  },
  {
    id: "bal2",
    employeeId: "e3",
    employeeNumber: "EMP-00414",
    employeeName: "Ibrahim Musa",
    initials: "IM",
    accent: "#2857FF",
    department: "Security",
    clientCompany: "Harbor Logistics Ltd",
    year: 2026,
    annualEntitled: 15,
    annualUsed: 6,
    annualPending: 0,
    sickEntitled: 10,
    sickUsed: 3,
    casualEntitled: 5,
    casualUsed: 0,
  },
  {
    id: "bal3",
    employeeId: "e2",
    employeeNumber: "EMP-00413",
    employeeName: "Chioma Eze",
    initials: "CE",
    accent: "#08bb1e",
    department: "Facilities",
    clientCompany: "BrightPath Facilities",
    year: 2026,
    annualEntitled: 15,
    annualUsed: 8,
    annualPending: 0,
    sickEntitled: 10,
    sickUsed: 0,
    casualEntitled: 5,
    casualUsed: 1,
  },
  {
    id: "bal4",
    employeeId: "e5",
    employeeNumber: "EMP-00416",
    employeeName: "Samuel Adeyemi",
    initials: "SA",
    accent: "#1f9e8f",
    department: "Housekeeping",
    clientCompany: "Cedar Health Services",
    year: 2026,
    annualEntitled: 15,
    annualUsed: 5,
    annualPending: 5,
    sickEntitled: 10,
    sickUsed: 2,
    casualEntitled: 5,
    casualUsed: 0,
  },
  {
    id: "bal5",
    employeeId: "e1",
    employeeNumber: "EMP-00412",
    employeeName: "Amina Yusuf",
    initials: "AY",
    accent: "#e11d48",
    department: "Operations",
    clientCompany: null,
    year: 2026,
    annualEntitled: 20,
    annualUsed: 7,
    annualPending: 0,
    sickEntitled: 12,
    sickUsed: 1,
    casualEntitled: 5,
    casualUsed: 3,
  },
  {
    id: "bal6",
    employeeId: "e6",
    employeeNumber: "EMP-00417",
    employeeName: "Fatima Bello",
    initials: "FB",
    accent: "#7c3aed",
    department: "Housekeeping",
    clientCompany: "Cedar Health Services",
    year: 2026,
    annualEntitled: 15,
    annualUsed: 2,
    annualPending: 0,
    sickEntitled: 10,
    sickUsed: 0,
    casualEntitled: 5,
    casualUsed: 1,
  },
];

export const demoUpcomingLeave: UpcomingLeave[] = [
  {
    id: "up1",
    requestId: "lv1",
    employeeName: "Ngozi Okeke",
    initials: "NO",
    accent: "#d4921a",
    leaveType: "Annual Leave",
    startLabel: "10 Dec 2026",
    endLabel: "14 Dec 2026",
    businessDays: 3,
    clientCompany: "Summit Retail Group",
    workLocation: "Lekki Mall",
  },
  {
    id: "up2",
    requestId: "lv2",
    employeeName: "Ibrahim Musa",
    initials: "IM",
    accent: "#2857FF",
    leaveType: "Sick Leave",
    startLabel: "15 Dec 2026",
    endLabel: "16 Dec 2026",
    businessDays: 2,
    clientCompany: "Harbor Logistics Ltd",
    workLocation: "Apapa Depot",
  },
  {
    id: "up3",
    requestId: "lv5",
    employeeName: "Samuel Adeyemi",
    initials: "SA",
    accent: "#1f9e8f",
    leaveType: "Annual Leave",
    startLabel: "23 Dec 2026",
    endLabel: "31 Dec 2026",
    businessDays: 5,
    clientCompany: "Cedar Health Services",
    workLocation: "Ikeja Clinic",
  },
  {
    id: "up4",
    requestId: "lv4",
    employeeName: "Chioma Eze",
    initials: "CE",
    accent: "#08bb1e",
    leaveType: "Casual Leave",
    startLabel: "20 Dec 2026",
    endLabel: "20 Dec 2026",
    businessDays: 1,
    clientCompany: "BrightPath Facilities",
    workLocation: "Victoria Island Site",
  },
];