export type ReportCategory =
  | "Workforce"
  | "Attendance"
  | "Leave"
  | "Clients & Contracts"
  | "Payroll & Finance"
  | "Recruitment";

export type ReportFormat = "CSV" | "PDF" | "Excel";

export type ReportDefinition = {
  id: string;
  name: string;
  category: ReportCategory;
  description: string;
  formats: ReportFormat[];
  lastGenerated: string | null;
  schedule: string | null;
};

export const reportCategoryOptions: ReportCategory[] = [
  "Workforce",
  "Attendance",
  "Leave",
  "Clients & Contracts",
  "Payroll & Finance",
  "Recruitment",
];

export const reportPeriodOptions = [
  "Last 7 days",
  "Last 30 days",
  "This month",
  "Last quarter",
  "Year to date",
  "Custom range",
] as const;

export const demoReportKpis = [
  {
    label: "Active workforce",
    value: "850",
    hint: "+4.2% vs last month",
    tone: "success" as const,
  },
  {
    label: "Avg. attendance rate",
    value: "94.6%",
    hint: "Across deployed sites",
    tone: "success" as const,
  },
  {
    label: "Leave utilisation",
    value: "61%",
    hint: "Of annual entitlement used",
    tone: "muted" as const,
  },
  {
    label: "Invoice collection",
    value: "87%",
    hint: "Paid within terms",
    tone: "warning" as const,
  },
];

export const demoHeadcountTrend = [
  { month: "Jul", internal: 82, outsourced: 690, deployed: 710 },
  { month: "Aug", internal: 85, outsourced: 705, deployed: 728 },
  { month: "Sep", internal: 88, outsourced: 718, deployed: 745 },
  { month: "Oct", internal: 90, outsourced: 732, deployed: 760 },
  { month: "Nov", internal: 93, outsourced: 744, deployed: 778 },
  { month: "Dec", internal: 96, outsourced: 754, deployed: 792 },
];

export const demoAttendanceTrend = [
  { day: "Mon", present: 742, late: 28, absent: 18 },
  { day: "Tue", present: 751, late: 22, absent: 15 },
  { day: "Wed", present: 738, late: 31, absent: 21 },
  { day: "Thu", present: 746, late: 25, absent: 17 },
  { day: "Fri", present: 729, late: 34, absent: 25 },
  { day: "Sat", present: 412, late: 12, absent: 9 },
  { day: "Sun", present: 186, late: 4, absent: 6 },
];

export const demoClientMix = [
  { name: "Facilities", value: 32, color: "#08bb1e" },
  { name: "Security", value: 24, color: "#051c3d" },
  { name: "Logistics", value: 18, color: "#2857FF" },
  { name: "Retail", value: 14, color: "#ff9500" },
  { name: "Other", value: 12, color: "#59697f" },
];

export const demoReports: ReportDefinition[] = [
  {
    id: "r1",
    name: "Workforce Headcount Summary",
    category: "Workforce",
    description:
      "Internal vs outsourced headcount, deployment status, and growth trend.",
    formats: ["CSV", "PDF", "Excel"],
    lastGenerated: "Today, 08:40",
    schedule: "Weekly · Mondays",
  },
  {
    id: "r2",
    name: "Employee Deployment Register",
    category: "Workforce",
    description:
      "Active placements by client, department, location, and supervisor.",
    formats: ["CSV", "Excel"],
    lastGenerated: "Yesterday, 18:12",
    schedule: null,
  },
  {
    id: "r3",
    name: "Daily Attendance Summary",
    category: "Attendance",
    description:
      "Present, late, and absent counts across clients and work locations.",
    formats: ["CSV", "PDF"],
    lastGenerated: "Today, 07:05",
    schedule: "Daily · 07:00",
  },
  {
    id: "r4",
    name: "Attendance Exceptions",
    category: "Attendance",
    description:
      "Missing punches, late arrivals beyond grace, and correction requests.",
    formats: ["CSV", "Excel"],
    lastGenerated: "12 Dec 2026",
    schedule: null,
  },
  {
    id: "r5",
    name: "Leave Balance & Utilisation",
    category: "Leave",
    description:
      "Entitlement, usage, carryover, and pending leave by employee and type.",
    formats: ["CSV", "PDF", "Excel"],
    lastGenerated: "10 Dec 2026",
    schedule: "Monthly · 1st",
  },
  {
    id: "r6",
    name: "Leave Approval Turnaround",
    category: "Leave",
    description:
      "Average time to approve leave by stage and role in the workflow.",
    formats: ["CSV", "PDF"],
    lastGenerated: null,
    schedule: null,
  },
  {
    id: "r7",
    name: "Client Contract Status",
    category: "Clients & Contracts",
    description:
      "Active, expiring, and ended contracts with headcount and fee summary.",
    formats: ["CSV", "PDF", "Excel"],
    lastGenerated: "08 Dec 2026",
    schedule: "Weekly · Fridays",
  },
  {
    id: "r8",
    name: "Client Workforce Cost",
    category: "Clients & Contracts",
    description:
      "Billing rates and estimated monthly cost by client and contract.",
    formats: ["Excel", "PDF"],
    lastGenerated: "05 Dec 2026",
    schedule: null,
  },
  {
    id: "r9",
    name: "Payroll Run Summary",
    category: "Payroll & Finance",
    description:
      "Gross, deductions, net pay, and approval status for each payroll cycle.",
    formats: ["CSV", "PDF", "Excel"],
    lastGenerated: "28 Nov 2026",
    schedule: "Monthly · cut-off +1",
  },
  {
    id: "r10",
    name: "Outstanding Client Invoices",
    category: "Payroll & Finance",
    description:
      "Open invoices, ageing buckets, and collection performance by client.",
    formats: ["CSV", "Excel"],
    lastGenerated: "Today, 09:20",
    schedule: "Weekly · Mondays",
  },
  {
    id: "r11",
    name: "Recruitment Pipeline",
    category: "Recruitment",
    description:
      "Open vacancies, candidates by stage, and time-to-fill metrics.",
    formats: ["CSV", "PDF"],
    lastGenerated: "11 Dec 2026",
    schedule: null,
  },
  {
    id: "r12",
    name: "Offer-to-Hire Conversion",
    category: "Recruitment",
    description:
      "Offers issued, accepted, declined, and conversion by recruiter.",
    formats: ["CSV", "Excel"],
    lastGenerated: null,
    schedule: null,
  },
];
