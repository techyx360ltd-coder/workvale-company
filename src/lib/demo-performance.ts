import {
  demoEmployees,
  fullName,
  type EmployeeRecord,
} from "@/lib/demo-employees";

export type AppraisalStatus =
  | "Not started"
  | "Self-review"
  | "Supervisor review"
  | "HR calibration"
  | "Completed"
  | "Overdue";

export type AppraisalType =
  | "Annual"
  | "Mid-year"
  | "Probation"
  | "PIP"
  | "Project close-out";

export type AppraisalRecommendation =
  | "Confirm in role"
  | "Promote"
  | "Development plan"
  | "PIP"
  | "End deployment"
  | "Pending";

export type GoalStatus = "On track" | "At risk" | "Behind" | "Completed";

export type ReviewCycleStatus = "Draft" | "Active" | "Closing" | "Closed";

export type PerformanceTab = "appraisals" | "goals" | "cycles";

export type AppraisalCompetency = {
  name: string;
  score: number;
  max: number;
};

export type AppraisalRecord = {
  id: string;
  reference: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  accent: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientCompany: string | null;
  cycleId: string;
  cycleName: string;
  type: AppraisalType;
  status: AppraisalStatus;
  overallScore: number | null;
  recommendation: AppraisalRecommendation;
  reviewer: string;
  dueLabel: string;
  dueIso: string;
  submittedLabel: string | null;
  summary: string;
  competencies: AppraisalCompetency[];
};

export type PerformanceGoal = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  accent: string;
  jobTitle: string;
  clientCompany: string | null;
  title: string;
  description: string;
  progress: number;
  status: GoalStatus;
  dueLabel: string;
  owner: string;
};

export type ReviewCycle = {
  id: string;
  name: string;
  type: AppraisalType;
  status: ReviewCycleStatus;
  periodLabel: string;
  dueLabel: string;
  population: string;
  expectedCount: number;
  completedCount: number;
  template: string;
};

export const performanceTabs: { id: PerformanceTab; label: string }[] = [
  { id: "appraisals", label: "Appraisals" },
  { id: "goals", label: "Goals" },
  { id: "cycles", label: "Review cycles" },
];

export const appraisalStatusOptions: AppraisalStatus[] = [
  "Not started",
  "Self-review",
  "Supervisor review",
  "HR calibration",
  "Completed",
  "Overdue",
];

export const appraisalTypeOptions: AppraisalType[] = [
  "Annual",
  "Mid-year",
  "Probation",
  "PIP",
  "Project close-out",
];

export const goalStatusOptions: GoalStatus[] = [
  "On track",
  "At risk",
  "Behind",
  "Completed",
];

export const reviewCycleStatusOptions: ReviewCycleStatus[] = [
  "Draft",
  "Active",
  "Closing",
  "Closed",
];

function staff(id: string): EmployeeRecord {
  const employee = demoEmployees.find((row) => row.id === id);
  if (!employee) {
    throw new Error(`Unknown demo employee ${id}`);
  }
  return employee;
}

function person(id: string) {
  const employee = staff(id);
  return {
    employeeId: employee.id,
    employeeNumber: employee.employeeId,
    employeeName: fullName(employee),
    initials: employee.initials,
    accent: employee.accent,
    jobTitle: employee.jobTitle,
    department: employee.department,
    workLocation: employee.workLocation,
    clientCompany: employee.clientCompany,
  };
}

export const demoReviewCycles: ReviewCycle[] = [
  {
    id: "cycle-h2-2026",
    name: "H2 2026 Annual Review",
    type: "Annual",
    status: "Active",
    periodLabel: "1 Jul – 31 Dec 2026",
    dueLabel: "31 Jan 2027",
    population: "All active employees",
    expectedCount: 86,
    completedCount: 19,
    template: "Company + client supervisor (outsourced)",
  },
  {
    id: "cycle-probation-q4",
    name: "Q4 2026 Probation",
    type: "Probation",
    status: "Closing",
    periodLabel: "1 Oct – 31 Dec 2026",
    dueLabel: "15 Jan 2027",
    population: "New hires in probation",
    expectedCount: 12,
    completedCount: 8,
    template: "90-day probation checklist",
  },
  {
    id: "cycle-mid-2026",
    name: "Mid-year 2026",
    type: "Mid-year",
    status: "Closed",
    periodLabel: "1 Jan – 30 Jun 2026",
    dueLabel: "31 Jul 2026",
    population: "Deployed client teams",
    expectedCount: 64,
    completedCount: 61,
    template: "Site performance snapshot",
  },
  {
    id: "cycle-pip-dec",
    name: "December PIP check-ins",
    type: "PIP",
    status: "Draft",
    periodLabel: "1 Dec – 31 Dec 2026",
    dueLabel: "20 Dec 2026",
    population: "Employees on PIP",
    expectedCount: 3,
    completedCount: 0,
    template: "Performance improvement plan",
  },
];

export const demoAppraisals: AppraisalRecord[] = [
  {
    id: "ap1",
    reference: "APR-2026-0412",
    ...person("e1"),
    cycleId: "cycle-h2-2026",
    cycleName: "H2 2026 Annual Review",
    type: "Annual",
    status: "HR calibration",
    overallScore: 4.2,
    recommendation: "Promote",
    reviewer: "Ada Okonkwo",
    dueLabel: "31 Jan 2027",
    dueIso: "2027-01-31",
    submittedLabel: "09 Dec 2026",
    summary:
      "Consistently coordinates client deployments and coaches site leads. Ready for a broader operations mandate.",
    competencies: [
      { name: "Leadership", score: 4.5, max: 5 },
      { name: "Delivery", score: 4.2, max: 5 },
      { name: "Client handling", score: 4.0, max: 5 },
      { name: "People development", score: 4.1, max: 5 },
    ],
  },
  {
    id: "ap2",
    reference: "APR-2026-0413",
    ...person("e2"),
    cycleId: "cycle-h2-2026",
    cycleName: "H2 2026 Annual Review",
    type: "Annual",
    status: "Supervisor review",
    overallScore: 3.6,
    recommendation: "Confirm in role",
    reviewer: "Kemi Adewale",
    dueLabel: "31 Jan 2027",
    dueIso: "2027-01-31",
    submittedLabel: "11 Dec 2026",
    summary:
      "Strong customer recovery scores at Ikeja. Needs tighter shift handover notes for weekend coverage.",
    competencies: [
      { name: "Service quality", score: 4.0, max: 5 },
      { name: "Attendance", score: 3.4, max: 5 },
      { name: "Teamwork", score: 3.5, max: 5 },
      { name: "Process adherence", score: 3.5, max: 5 },
    ],
  },
  {
    id: "ap3",
    reference: "APR-2026-0414",
    ...person("e3"),
    cycleId: "cycle-h2-2026",
    cycleName: "H2 2026 Annual Review",
    type: "Annual",
    status: "Self-review",
    overallScore: null,
    recommendation: "Pending",
    reviewer: "Tunde Balogun",
    dueLabel: "31 Jan 2027",
    dueIso: "2027-01-31",
    submittedLabel: null,
    summary:
      "Self-assessment opened. Client supervisor at BrightPath has not started scoring.",
    competencies: [
      { name: "Punctuality", score: 0, max: 5 },
      { name: "Site presence", score: 0, max: 5 },
      { name: "Incident handling", score: 0, max: 5 },
      { name: "Professionalism", score: 0, max: 5 },
    ],
  },
  {
    id: "ap4",
    reference: "APR-2026-0418",
    ...person("e7"),
    cycleId: "cycle-probation-q4",
    cycleName: "Q4 2026 Probation",
    type: "Probation",
    status: "Overdue",
    overallScore: 2.8,
    recommendation: "PIP",
    reviewer: "Chinedu Obi",
    dueLabel: "15 Dec 2026",
    dueIso: "2026-12-15",
    submittedLabel: null,
    summary:
      "Probation review is overdue. Attendance and picking accuracy are below Harbor Logistics targets.",
    competencies: [
      { name: "Accuracy", score: 2.6, max: 5 },
      { name: "Attendance", score: 2.4, max: 5 },
      { name: "Safety", score: 3.5, max: 5 },
      { name: "Coachability", score: 2.8, max: 5 },
    ],
  },
  {
    id: "ap5",
    reference: "APR-2026-0423",
    ...person("e12"),
    cycleId: "cycle-probation-q4",
    cycleName: "Q4 2026 Probation",
    type: "Probation",
    status: "Completed",
    overallScore: 4.0,
    recommendation: "Confirm in role",
    reviewer: "Kemi Adewale",
    dueLabel: "15 Jan 2027",
    dueIso: "2027-01-15",
    submittedLabel: "04 Dec 2026",
    summary:
      "Probation passed. Front-desk presentation and visitor logs meet Summit Retail standards.",
    competencies: [
      { name: "Guest experience", score: 4.3, max: 5 },
      { name: "Reliability", score: 4.0, max: 5 },
      { name: "Admin accuracy", score: 3.8, max: 5 },
      { name: "Teamwork", score: 3.9, max: 5 },
    ],
  },
  {
    id: "ap6",
    reference: "APR-2026-0420",
    ...person("e9"),
    cycleId: "cycle-h2-2026",
    cycleName: "H2 2026 Annual Review",
    type: "Annual",
    status: "Not started",
    overallScore: null,
    recommendation: "Pending",
    reviewer: "Yemi Afolabi",
    dueLabel: "31 Jan 2027",
    dueIso: "2027-01-31",
    submittedLabel: null,
    summary:
      "Cycle packet issued. Waiting for employee acknowledgement before scoring opens.",
    competencies: [
      { name: "Cleanliness", score: 0, max: 5 },
      { name: "Attendance", score: 0, max: 5 },
      { name: "Safety", score: 0, max: 5 },
      { name: "Client feedback", score: 0, max: 5 },
    ],
  },
  {
    id: "ap7",
    reference: "APR-2026-0415",
    ...person("e4"),
    cycleId: "cycle-h2-2026",
    cycleName: "H2 2026 Annual Review",
    type: "Annual",
    status: "Completed",
    overallScore: 4.5,
    recommendation: "Promote",
    reviewer: "Ada Okonkwo",
    dueLabel: "31 Jan 2027",
    dueIso: "2027-01-31",
    submittedLabel: "02 Dec 2026",
    summary:
      "Owns leave and request queues with few SLA misses. Recommended for senior People Operations role.",
    competencies: [
      { name: "HR operations", score: 4.6, max: 5 },
      { name: "Confidentiality", score: 4.8, max: 5 },
      { name: "Stakeholder mgmt", score: 4.2, max: 5 },
      { name: "Initiative", score: 4.4, max: 5 },
    ],
  },
  {
    id: "ap8",
    reference: "APR-2026-0419",
    ...person("e8"),
    cycleId: "cycle-h2-2026",
    cycleName: "H2 2026 Annual Review",
    type: "Annual",
    status: "Supervisor review",
    overallScore: 3.9,
    recommendation: "Development plan",
    reviewer: "Ada Okonkwo",
    dueLabel: "31 Jan 2027",
    dueIso: "2027-01-31",
    submittedLabel: "08 Dec 2026",
    summary:
      "Hiring SLAs are solid. Needs more structured interview scorecards before leading a desk.",
    competencies: [
      { name: "Sourcing", score: 4.1, max: 5 },
      { name: "Candidate experience", score: 4.0, max: 5 },
      { name: "Documentation", score: 3.5, max: 5 },
      { name: "Collaboration", score: 4.0, max: 5 },
    ],
  },
  {
    id: "ap9",
    reference: "APR-2026-0422",
    ...person("e7"),
    cycleId: "cycle-h2-2026",
    cycleName: "H2 2026 Annual Review",
    type: "Annual",
    status: "Overdue",
    overallScore: null,
    recommendation: "Pending",
    reviewer: "Chinedu Obi",
    dueLabel: "10 Dec 2026",
    dueIso: "2026-12-10",
    submittedLabel: null,
    summary:
      "Annual packet not opened. Supervisor reminder already sent twice for Apapa Depot.",
    competencies: [
      { name: "Accuracy", score: 0, max: 5 },
      { name: "Attendance", score: 0, max: 5 },
      { name: "Safety", score: 0, max: 5 },
      { name: "Coachability", score: 0, max: 5 },
    ],
  },
];

export const demoPerformanceGoals: PerformanceGoal[] = [
  {
    id: "g1",
    ...pickGoalStaff("e2"),
    title: "CSAT above 90% at Ikeja",
    description:
      "Hold weekly mystery-shop scores at or above 90% for Summit Retail Ikeja.",
    progress: 72,
    status: "On track",
    dueLabel: "31 Dec 2026",
    owner: "Kemi Adewale",
  },
  {
    id: "g2",
    ...pickGoalStaff("e3"),
    title: "Zero unresolved night incidents",
    description:
      "Close every BrightPath night log within 12 hours with a named owner.",
    progress: 40,
    status: "At risk",
    dueLabel: "31 Dec 2026",
    owner: "Tunde Balogun",
  },
  {
    id: "g3",
    ...pickGoalStaff("e1"),
    title: "Deploy 12 additional officers",
    description:
      "Fill open Harbor and BrightPath slots without dropping fill rate below 97%.",
    progress: 58,
    status: "On track",
    dueLabel: "15 Jan 2027",
    owner: "Ada Okonkwo",
  },
  {
    id: "g4",
    ...pickGoalStaff("e7"),
    title: "Picking accuracy 99%",
    description: "Reduce mis-picks at Apapa Depot to under 1% of daily volume.",
    progress: 31,
    status: "Behind",
    dueLabel: "20 Dec 2026",
    owner: "Chinedu Obi",
  },
  {
    id: "g5",
    ...pickGoalStaff("e12"),
    title: "Visitor log completeness",
    description: "100% of mall visitors logged with ID type before badge issue.",
    progress: 100,
    status: "Completed",
    dueLabel: "30 Nov 2026",
    owner: "Kemi Adewale",
  },
  {
    id: "g6",
    ...pickGoalStaff("e4"),
    title: "Leave SLA under 48 hours",
    description: "HR decisions on leave and employee requests within two working days.",
    progress: 81,
    status: "On track",
    dueLabel: "31 Dec 2026",
    owner: "Ada Okonkwo",
  },
  {
    id: "g7",
    ...pickGoalStaff("e9"),
    title: "Client complaint rate below 2%",
    description: "Keep BrightPath Lekki cleanliness complaints under 2% of shifts.",
    progress: 64,
    status: "On track",
    dueLabel: "31 Dec 2026",
    owner: "Yemi Afolabi",
  },
  {
    id: "g8",
    ...pickGoalStaff("e8"),
    title: "Time-to-fill under 21 days",
    description: "Average time from approved vacancy to accepted offer under 21 days.",
    progress: 47,
    status: "At risk",
    dueLabel: "31 Jan 2027",
    owner: "Ada Okonkwo",
  },
];

function pickGoalStaff(id: string) {
  const employee = staff(id);
  return {
    employeeId: employee.id,
    employeeNumber: employee.employeeId,
    employeeName: fullName(employee),
    initials: employee.initials,
    accent: employee.accent,
    jobTitle: employee.jobTitle,
    clientCompany: employee.clientCompany,
  };
}
