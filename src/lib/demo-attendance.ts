export type AttendanceStatus =
  | "Present"
  | "Absent"
  | "Late"
  | "On leave"
  | "Day off";

export type AttendanceSource =
  | "Supervisor"
  | "Manual entry"
  | "Self check-in"
  | "System";

export type AttendanceRegisterTab = "daily" | "monthly" | "missing";

export type AttendanceRecord = {
  id: string;
  dateIso: string;
  dateLabel: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  accent: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientCompany: string | null;
  status: AttendanceStatus;
  clockIn: string | null;
  clockOut: string | null;
  overtimeHours: number;
  source: AttendanceSource;
  submittedBy: string;
  notes: string | null;
};

export type MonthlyAttendanceSummary = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  accent: string;
  clientCompany: string | null;
  department: string;
  workLocation: string;
  expectedDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  leaveDays: number;
  overtimeHours: number;
  attendanceRate: number;
};

export type MissingAttendanceAlert = {
  id: string;
  dateIso: string;
  dateLabel: string;
  scope: string;
  clientCompany: string | null;
  location: string;
  expectedCount: number;
  submittedCount: number;
  missingCount: number;
  supervisor: string;
};

export const attendanceStatusOptions: AttendanceStatus[] = [
  "Present",
  "Absent",
  "Late",
  "On leave",
  "Day off",
];

export const attendanceRegisterTabs: {
  id: AttendanceRegisterTab;
  label: string;
}[] = [
  { id: "daily", label: "Daily register" },
  { id: "monthly", label: "Monthly summary" },
  { id: "missing", label: "Missing submissions" },
];

export const demoAttendanceDateIso = "2026-12-12";

export const demoAttendanceRecords: AttendanceRecord[] = [
  {
    id: "att1",
    dateIso: "2026-12-12",
    dateLabel: "12 Dec 2026",
    employeeId: "e2",
    employeeNumber: "EMP-00413",
    employeeName: "Chioma Eze",
    initials: "CE",
    accent: "#08bb1e",
    jobTitle: "Facility Officer",
    department: "Facilities",
    workLocation: "Victoria Island Site",
    clientCompany: "BrightPath Facilities",
    status: "Present",
    clockIn: "07:58",
    clockOut: "17:05",
    overtimeHours: 0.1,
    source: "Supervisor",
    submittedBy: "Tunde Balogun",
    notes: null,
  },
  {
    id: "att2",
    dateIso: "2026-12-12",
    dateLabel: "12 Dec 2026",
    employeeId: "e3",
    employeeNumber: "EMP-00414",
    employeeName: "Ibrahim Musa",
    initials: "IM",
    accent: "#2857FF",
    jobTitle: "Security Officer",
    department: "Security",
    workLocation: "Apapa Depot",
    clientCompany: "Harbor Logistics Ltd",
    status: "Late",
    clockIn: "08:27",
    clockOut: "17:10",
    overtimeHours: 0.2,
    source: "Supervisor",
    submittedBy: "Tunde Balogun",
    notes: "Traffic delay on Apapa expressway",
  },
  {
    id: "att3",
    dateIso: "2026-12-12",
    dateLabel: "12 Dec 2026",
    employeeId: "e4",
    employeeNumber: "EMP-00415",
    employeeName: "Ngozi Okeke",
    initials: "NO",
    accent: "#d4921a",
    jobTitle: "Retail Associate",
    department: "Retail Ops",
    workLocation: "Lekki Mall",
    clientCompany: "Summit Retail Group",
    status: "On leave",
    clockIn: null,
    clockOut: null,
    overtimeHours: 0,
    source: "System",
    submittedBy: "Leave workflow",
    notes: "Annual leave approved",
  },
  {
    id: "att4",
    dateIso: "2026-12-12",
    dateLabel: "12 Dec 2026",
    employeeId: "e5",
    employeeNumber: "EMP-00416",
    employeeName: "Samuel Adeyemi",
    initials: "SA",
    accent: "#1f9e8f",
    jobTitle: "Cleaner",
    department: "Housekeeping",
    workLocation: "Ikeja Clinic",
    clientCompany: "Cedar Health Services",
    status: "Absent",
    clockIn: null,
    clockOut: null,
    overtimeHours: 0,
    source: "Supervisor",
    submittedBy: "Fatima Bello",
    notes: "No call, no show",
  },
  {
    id: "att5",
    dateIso: "2026-12-12",
    dateLabel: "12 Dec 2026",
    employeeId: "e1",
    employeeNumber: "EMP-00412",
    employeeName: "Adebayo Oladimeji",
    initials: "AO",
    accent: "#051C3D",
    jobTitle: "Operations Manager",
    department: "Operations",
    workLocation: "Lagos HQ",
    clientCompany: null,
    status: "Present",
    clockIn: "08:02",
    clockOut: "18:20",
    overtimeHours: 1.3,
    source: "Manual entry",
    submittedBy: "Ada Okonkwo",
    notes: null,
  },
  {
    id: "att6",
    dateIso: "2026-12-12",
    dateLabel: "12 Dec 2026",
    employeeId: "e6",
    employeeNumber: "EMP-00417",
    employeeName: "Blessing Okoro",
    initials: "BO",
    accent: "#7c3aed",
    jobTitle: "Site Lead",
    department: "Operations",
    workLocation: "Victoria Island Site",
    clientCompany: "BrightPath Facilities",
    status: "Present",
    clockIn: "07:45",
    clockOut: "17:00",
    overtimeHours: 0,
    source: "Supervisor",
    submittedBy: "Tunde Balogun",
    notes: null,
  },
  {
    id: "att7",
    dateIso: "2026-12-11",
    dateLabel: "11 Dec 2026",
    employeeId: "e2",
    employeeNumber: "EMP-00413",
    employeeName: "Chioma Eze",
    initials: "CE",
    accent: "#08bb1e",
    jobTitle: "Facility Officer",
    department: "Facilities",
    workLocation: "Victoria Island Site",
    clientCompany: "BrightPath Facilities",
    status: "Present",
    clockIn: "08:00",
    clockOut: "17:02",
    overtimeHours: 0,
    source: "Supervisor",
    submittedBy: "Tunde Balogun",
    notes: null,
  },
  {
    id: "att8",
    dateIso: "2026-12-11",
    dateLabel: "11 Dec 2026",
    employeeId: "e3",
    employeeNumber: "EMP-00414",
    employeeName: "Ibrahim Musa",
    initials: "IM",
    accent: "#2857FF",
    jobTitle: "Security Officer",
    department: "Security",
    workLocation: "Apapa Depot",
    clientCompany: "Harbor Logistics Ltd",
    status: "Day off",
    clockIn: null,
    clockOut: null,
    overtimeHours: 0,
    source: "System",
    submittedBy: "Roster",
    notes: "Rostered rest day",
  },
  {
    id: "att9",
    dateIso: "2026-12-11",
    dateLabel: "11 Dec 2026",
    employeeId: "e5",
    employeeNumber: "EMP-00416",
    employeeName: "Samuel Adeyemi",
    initials: "SA",
    accent: "#1f9e8f",
    jobTitle: "Cleaner",
    department: "Housekeeping",
    workLocation: "Ikeja Clinic",
    clientCompany: "Cedar Health Services",
    status: "Late",
    clockIn: "08:40",
    clockOut: "17:05",
    overtimeHours: 0,
    source: "Supervisor",
    submittedBy: "Fatima Bello",
    notes: "Arrived after grace period",
  },
  {
    id: "att10",
    dateIso: "2026-12-10",
    dateLabel: "10 Dec 2026",
    employeeId: "e6",
    employeeNumber: "EMP-00417",
    employeeName: "Blessing Okoro",
    initials: "BO",
    accent: "#7c3aed",
    jobTitle: "Site Lead",
    department: "Operations",
    workLocation: "Victoria Island Site",
    clientCompany: "BrightPath Facilities",
    status: "Present",
    clockIn: "07:50",
    clockOut: "19:15",
    overtimeHours: 2.3,
    source: "Supervisor",
    submittedBy: "Tunde Balogun",
    notes: "Covered evening handover",
  },
];

export const demoMonthlyAttendance: MonthlyAttendanceSummary[] = [
  {
    id: "m1",
    employeeId: "e2",
    employeeNumber: "EMP-00413",
    employeeName: "Chioma Eze",
    initials: "CE",
    accent: "#08bb1e",
    clientCompany: "BrightPath Facilities",
    department: "Facilities",
    workLocation: "Victoria Island Site",
    expectedDays: 22,
    presentDays: 20,
    absentDays: 0,
    lateDays: 1,
    leaveDays: 1,
    overtimeHours: 4.5,
    attendanceRate: 95,
  },
  {
    id: "m2",
    employeeId: "e3",
    employeeNumber: "EMP-00414",
    employeeName: "Ibrahim Musa",
    initials: "IM",
    accent: "#2857FF",
    clientCompany: "Harbor Logistics Ltd",
    department: "Security",
    workLocation: "Apapa Depot",
    expectedDays: 22,
    presentDays: 18,
    absentDays: 1,
    lateDays: 2,
    leaveDays: 1,
    overtimeHours: 6.0,
    attendanceRate: 86,
  },
  {
    id: "m3",
    employeeId: "e5",
    employeeNumber: "EMP-00416",
    employeeName: "Samuel Adeyemi",
    initials: "SA",
    accent: "#1f9e8f",
    clientCompany: "Cedar Health Services",
    department: "Housekeeping",
    workLocation: "Ikeja Clinic",
    expectedDays: 22,
    presentDays: 16,
    absentDays: 3,
    lateDays: 2,
    leaveDays: 1,
    overtimeHours: 1.0,
    attendanceRate: 73,
  },
  {
    id: "m4",
    employeeId: "e6",
    employeeNumber: "EMP-00417",
    employeeName: "Blessing Okoro",
    initials: "BO",
    accent: "#7c3aed",
    clientCompany: "BrightPath Facilities",
    department: "Operations",
    workLocation: "Victoria Island Site",
    expectedDays: 22,
    presentDays: 21,
    absentDays: 0,
    lateDays: 0,
    leaveDays: 1,
    overtimeHours: 8.5,
    attendanceRate: 100,
  },
  {
    id: "m5",
    employeeId: "e1",
    employeeNumber: "EMP-00412",
    employeeName: "Adebayo Oladimeji",
    initials: "AO",
    accent: "#051C3D",
    clientCompany: null,
    department: "Operations",
    workLocation: "Lagos HQ",
    expectedDays: 22,
    presentDays: 21,
    absentDays: 0,
    lateDays: 1,
    leaveDays: 0,
    overtimeHours: 12.0,
    attendanceRate: 100,
  },
];

export const demoMissingAttendance: MissingAttendanceAlert[] = [
  {
    id: "miss1",
    dateIso: "2026-12-13",
    dateLabel: "13 Dec 2026",
    scope: "Client team",
    clientCompany: "Northgate Security",
    location: "Ajah Gatehouse",
    expectedCount: 12,
    submittedCount: 0,
    missingCount: 12,
    supervisor: "Yemi Afolabi",
  },
  {
    id: "miss2",
    dateIso: "2026-12-12",
    dateLabel: "12 Dec 2026",
    scope: "Client team",
    clientCompany: "Summit Retail Group",
    location: "Lekki Mall",
    expectedCount: 8,
    submittedCount: 5,
    missingCount: 3,
    supervisor: "Kemi Adewale",
  },
  {
    id: "miss3",
    dateIso: "2026-12-12",
    dateLabel: "12 Dec 2026",
    scope: "Internal",
    clientCompany: null,
    location: "Lagos HQ",
    expectedCount: 14,
    submittedCount: 11,
    missingCount: 3,
    supervisor: "Ada Okonkwo",
  },
  {
    id: "miss4",
    dateIso: "2026-12-11",
    dateLabel: "11 Dec 2026",
    scope: "Client team",
    clientCompany: "GreenFields Agro",
    location: "Ibadan Farm Hub",
    expectedCount: 6,
    submittedCount: 4,
    missingCount: 2,
    supervisor: "Chinedu Obi",
  },
];
