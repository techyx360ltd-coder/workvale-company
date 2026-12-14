export const demoCompanyProfile = {
  name: "Global Talent Solutions",
  workspace: "GTS Workspace",
  initials: "AO",
  adminName: "Ada Okonkwo",
  firstName: "Ada",
  adminEmail: "ada@globaltalent.com",
  role: "Org Owner",
};

export const demoDashboardKpis = [
  {
    label: "Total Employees",
    value: "850",
    hint: "Across all classifications",
    tone: "muted" as const,
  },
  {
    label: "Deployed Employees",
    value: "792",
    hint: "Currently assigned to clients",
    tone: "success" as const,
  },
  {
    label: "Client Companies",
    value: "24",
    hint: "Active business clients",
    tone: "muted" as const,
  },
  {
    label: "Undeployed Employees",
    value: "58",
    hint: "Available for deployment",
    tone: "warning" as const,
  },
  {
    label: "Pending Leave Requests",
    value: "12",
    hint: "Awaiting review",
    tone: "warning" as const,
  },
  {
    label: "Open Vacancies",
    value: "8",
    hint: "Currently recruiting",
    tone: "muted" as const,
  },
  {
    label: "Pending Payroll",
    value: "₦0",
    hint: "Awaiting processing",
    tone: "success" as const,
  },
  {
    label: "Outstanding Invoices",
    value: "₦0",
    hint: "Awaiting client payment",
    tone: "success" as const,
  },
];

export const demoEmploymentMix = [
  { name: "Outsourced", value: 754, color: "#08bb1e" },
  { name: "Internal", value: 96, color: "#051c3d" },
];

export const demoDeploymentBars = [
  { name: "Deployed", value: 792, color: "#08bb1e" },
  { name: "Undeployed", value: 58, color: "#ff9500" },
  { name: "On leave", value: 21, color: "#59697f" },
];

export const demoClients = [
  {
    id: "cl1",
    name: "BrightPath Facilities",
    activeEmployees: 186,
    activeContracts: 3,
    contractStatus: "Active" as const,
    accountManager: "Tunde Adebayo",
  },
  {
    id: "cl2",
    name: "Harbor Logistics Ltd",
    activeEmployees: 142,
    activeContracts: 2,
    contractStatus: "Active" as const,
    accountManager: "Ngozi Eze",
  },
  {
    id: "cl3",
    name: "Summit Retail Group",
    activeEmployees: 98,
    activeContracts: 1,
    contractStatus: "Expiring soon" as const,
    accountManager: "Ibrahim Musa",
  },
  {
    id: "cl4",
    name: "Cedar Health Services",
    activeEmployees: 74,
    activeContracts: 2,
    contractStatus: "Active" as const,
    accountManager: "Ada Okonkwo",
  },
];

export const demoAttendance = {
  present: 718,
  absent: 34,
  late: 22,
  notSubmitted: 5,
};

export const demoFinance = {
  revenue: "₦48.2M",
  payrollExpenses: "₦31.6M",
  operatingExpenses: "₦6.4M",
  outstandingReceivables: "₦0",
  monthly: [
    { month: "Jul", revenue: 38, expenses: 29 },
    { month: "Aug", revenue: 41, expenses: 31 },
    { month: "Sep", revenue: 39, expenses: 30 },
    { month: "Oct", revenue: 44, expenses: 33 },
    { month: "Nov", revenue: 46, expenses: 35 },
    { month: "Dec", revenue: 48, expenses: 38 },
  ],
};

export const demoRecruitment = [
  { label: "Open Vacancies", value: "8" },
  { label: "Total Applicants", value: "214" },
  { label: "Shortlisted Candidates", value: "46" },
  { label: "Interviews Scheduled", value: "18" },
  { label: "Candidates Selected", value: "7" },
];

export const demoAttentionItems = [
  {
    text: "12 leave requests awaiting approval.",
    href: "/leave",
  },
  {
    text: "5 attendance reports not submitted.",
    href: "/attendance",
  },
  {
    text: "8 employee documents pending review.",
    href: "/employees",
  },
  {
    text: "4 invoices overdue.",
    href: "/client-invoicing",
  },
  {
    text: "2 payroll periods awaiting approval.",
    href: "/payroll",
  },
];

export const demoRecentActivities = [
  {
    activity: "New employee registered",
    performedBy: "Ngozi Eze",
    dateTime: "13 Dec 2026 · 13:42",
    status: "Completed" as const,
  },
  {
    activity: "Leave request submitted",
    performedBy: "Chinedu Bello",
    dateTime: "13 Dec 2026 · 12:18",
    status: "Pending" as const,
  },
  {
    activity: "Attendance report approved",
    performedBy: "Tunde Adebayo",
    dateTime: "13 Dec 2026 · 10:05",
    status: "Completed" as const,
  },
  {
    activity: "New client company added",
    performedBy: "Ada Okonkwo",
    dateTime: "12 Dec 2026 · 16:40",
    status: "Completed" as const,
  },
  {
    activity: "Payroll processed",
    performedBy: "Finance Ops",
    dateTime: "12 Dec 2026 · 11:20",
    status: "Completed" as const,
  },
];

export function greetingForNow(firstName: string) {
  const hour = new Date().getHours();
  const period =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return `${period}, ${firstName} 👋`;
}
