import {
  demoEmployees,
  fullName,
  type EmployeeRecord,
} from "@/lib/demo-employees";

export type TrainingTab = "enrolments" | "catalogue" | "sessions";

export type CourseType =
  | "Compliance"
  | "Safety"
  | "Client induction"
  | "Skills"
  | "Leadership";

export type CourseDelivery = "E-learning" | "Classroom" | "On-site" | "Blended";

export type CourseStatus = "Published" | "Draft" | "Archived";

export type EnrolmentStatus =
  | "Assigned"
  | "In progress"
  | "Completed"
  | "Overdue"
  | "Failed";

export type SessionStatus = "Upcoming" | "In progress" | "Completed" | "Cancelled";

export type TrainingCourse = {
  id: string;
  code: string;
  title: string;
  type: CourseType;
  delivery: CourseDelivery;
  durationHours: number;
  status: CourseStatus;
  mandatory: boolean;
  provider: string;
  description: string;
  enrolledCount: number;
  completedCount: number;
};

export type TrainingEnrolment = {
  id: string;
  reference: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  accent: string;
  jobTitle: string;
  workLocation: string;
  clientCompany: string | null;
  courseId: string;
  courseTitle: string;
  courseType: CourseType;
  status: EnrolmentStatus;
  progress: number;
  dueLabel: string;
  dueIso: string;
  assignedLabel: string;
  completedLabel: string | null;
  score: number | null;
  certificate: string | null;
  notes: string;
};

export type TrainingSession = {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  dateLabel: string;
  dateIso: string;
  timeLabel: string;
  location: string;
  clientCompany: string | null;
  facilitator: string;
  capacity: number;
  booked: number;
  status: SessionStatus;
  notes: string;
};

export const trainingTabs: { id: TrainingTab; label: string }[] = [
  { id: "enrolments", label: "Enrolments" },
  { id: "catalogue", label: "Catalogue" },
  { id: "sessions", label: "Sessions" },
];

export const courseTypeOptions: CourseType[] = [
  "Compliance",
  "Safety",
  "Client induction",
  "Skills",
  "Leadership",
];

export const courseDeliveryOptions: CourseDelivery[] = [
  "E-learning",
  "Classroom",
  "On-site",
  "Blended",
];

export const courseStatusOptions: CourseStatus[] = [
  "Published",
  "Draft",
  "Archived",
];

export const enrolmentStatusOptions: EnrolmentStatus[] = [
  "Assigned",
  "In progress",
  "Completed",
  "Overdue",
  "Failed",
];

export const sessionStatusOptions: SessionStatus[] = [
  "Upcoming",
  "In progress",
  "Completed",
  "Cancelled",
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
    workLocation: employee.workLocation,
    clientCompany: employee.clientCompany,
  };
}

export const demoTrainingCourses: TrainingCourse[] = [
  {
    id: "c-hse",
    code: "TRN-HSE-02",
    title: "HSE Level 2",
    type: "Safety",
    delivery: "Blended",
    durationHours: 8,
    status: "Published",
    mandatory: true,
    provider: "WorkVale Academy",
    description:
      "Core health, safety, and environment for all deployed site staff.",
    enrolledCount: 74,
    completedCount: 61,
  },
  {
    id: "c-brightpath",
    code: "TRN-IND-BP",
    title: "BrightPath site induction",
    type: "Client induction",
    delivery: "On-site",
    durationHours: 4,
    status: "Published",
    mandatory: true,
    provider: "BrightPath Facilities",
    description:
      "Access control, uniform, and visitor protocol for BrightPath locations.",
    enrolledCount: 18,
    completedCount: 15,
  },
  {
    id: "c-service",
    code: "TRN-CX-01",
    title: "Customer service excellence",
    type: "Skills",
    delivery: "Classroom",
    durationHours: 6,
    status: "Published",
    mandatory: false,
    provider: "WorkVale Academy",
    description:
      "Service recovery, complaint handling, and brand presence for retail sites.",
    enrolledCount: 22,
    completedCount: 9,
  },
  {
    id: "c-fire",
    code: "TRN-SAF-FM",
    title: "Fire marshal",
    type: "Safety",
    delivery: "Classroom",
    durationHours: 5,
    status: "Published",
    mandatory: true,
    provider: "Lagos Safety Institute",
    description: "Evacuation roles, extinguisher use, and assembly-point drills.",
    enrolledCount: 12,
    completedCount: 8,
  },
  {
    id: "c-ndpa",
    code: "TRN-CMP-NDPA",
    title: "NDPA & data handling",
    type: "Compliance",
    delivery: "E-learning",
    durationHours: 2,
    status: "Published",
    mandatory: true,
    provider: "WorkVale Academy",
    description:
      "Personal data handling for HR, payroll clerks, and client-facing staff.",
    enrolledCount: 40,
    completedCount: 33,
  },
  {
    id: "c-lead",
    code: "TRN-LD-01",
    title: "Site lead essentials",
    type: "Leadership",
    delivery: "Blended",
    durationHours: 12,
    status: "Published",
    mandatory: false,
    provider: "WorkVale Academy",
    description:
      "Roster, attendance, and coaching skills for supervisors at client sites.",
    enrolledCount: 8,
    completedCount: 3,
  },
  {
    id: "c-drive",
    code: "TRN-SAF-DRV",
    title: "Defensive driving",
    type: "Safety",
    delivery: "On-site",
    durationHours: 6,
    status: "Draft",
    mandatory: true,
    provider: "Harbor Logistics Ltd",
    description: "Depot and road safety for assigned drivers.",
    enrolledCount: 0,
    completedCount: 0,
  },
];

export const demoTrainingEnrolments: TrainingEnrolment[] = [
  {
    id: "en1",
    reference: "TRN-2026-1182",
    ...person("e2"),
    courseId: "c-service",
    courseTitle: "Customer service excellence",
    courseType: "Skills",
    status: "In progress",
    progress: 60,
    dueLabel: "20 Dec 2026",
    dueIso: "2026-12-20",
    assignedLabel: "02 Dec 2026",
    completedLabel: null,
    score: null,
    certificate: null,
    notes: "Classroom day 1 complete. Day 2 scheduled at Ikeja Branch.",
  },
  {
    id: "en2",
    reference: "TRN-2026-1183",
    ...person("e3"),
    courseId: "c-brightpath",
    courseTitle: "BrightPath site induction",
    courseType: "Client induction",
    status: "Completed",
    progress: 100,
    dueLabel: "30 Nov 2026",
    dueIso: "2026-11-30",
    assignedLabel: "18 Nov 2026",
    completedLabel: "22 Nov 2026",
    score: 92,
    certificate: "CERT-BP-4419",
    notes: "Passed on-site walkthrough with Tunde Balogun.",
  },
  {
    id: "en3",
    reference: "TRN-2026-1184",
    ...person("e9"),
    courseId: "c-hse",
    courseTitle: "HSE Level 2",
    courseType: "Safety",
    status: "Overdue",
    progress: 25,
    dueLabel: "08 Dec 2026",
    dueIso: "2026-12-08",
    assignedLabel: "15 Nov 2026",
    completedLabel: null,
    score: null,
    certificate: null,
    notes: "E-learning module 1 done. Practical not booked.",
  },
  {
    id: "en4",
    reference: "TRN-2026-1185",
    ...person("e7"),
    courseId: "c-hse",
    courseTitle: "HSE Level 2",
    courseType: "Safety",
    status: "Assigned",
    progress: 0,
    dueLabel: "31 Dec 2026",
    dueIso: "2026-12-31",
    assignedLabel: "10 Dec 2026",
    completedLabel: null,
    score: null,
    certificate: null,
    notes: "Mandatory before next Harbor shift block.",
  },
  {
    id: "en5",
    reference: "TRN-2026-1186",
    ...person("e4"),
    courseId: "c-ndpa",
    courseTitle: "NDPA & data handling",
    courseType: "Compliance",
    status: "Completed",
    progress: 100,
    dueLabel: "15 Dec 2026",
    dueIso: "2026-12-15",
    assignedLabel: "01 Dec 2026",
    completedLabel: "05 Dec 2026",
    score: 88,
    certificate: "CERT-NDPA-2201",
    notes: "Required for People Operations access to employee files.",
  },
  {
    id: "en6",
    reference: "TRN-2026-1187",
    ...person("e1"),
    courseId: "c-lead",
    courseTitle: "Site lead essentials",
    courseType: "Leadership",
    status: "In progress",
    progress: 45,
    dueLabel: "31 Jan 2027",
    dueIso: "2027-01-31",
    assignedLabel: "20 Nov 2026",
    completedLabel: null,
    score: null,
    certificate: null,
    notes: "Coaching module in progress. Field shadowing booked for January.",
  },
  {
    id: "en7",
    reference: "TRN-2026-1188",
    ...person("e12"),
    courseId: "c-fire",
    courseTitle: "Fire marshal",
    courseType: "Safety",
    status: "Completed",
    progress: 100,
    dueLabel: "10 Dec 2026",
    dueIso: "2026-12-10",
    assignedLabel: "18 Nov 2026",
    completedLabel: "03 Dec 2026",
    score: 81,
    certificate: "CERT-FM-1188",
    notes: "Named fire marshal for Summit Retail Abuja Mall.",
  },
  {
    id: "en8",
    reference: "TRN-2026-1189",
    ...person("e8"),
    courseId: "c-ndpa",
    courseTitle: "NDPA & data handling",
    courseType: "Compliance",
    status: "In progress",
    progress: 70,
    dueLabel: "18 Dec 2026",
    dueIso: "2026-12-18",
    assignedLabel: "04 Dec 2026",
    completedLabel: null,
    score: null,
    certificate: null,
    notes: "Quiz remaining after candidate-data module.",
  },
  {
    id: "en9",
    reference: "TRN-2026-1190",
    ...person("e3"),
    courseId: "c-hse",
    courseTitle: "HSE Level 2",
    courseType: "Safety",
    status: "Failed",
    progress: 100,
    dueLabel: "01 Dec 2026",
    dueIso: "2026-12-01",
    assignedLabel: "10 Nov 2026",
    completedLabel: "28 Nov 2026",
    score: 44,
    certificate: null,
    notes: "Failed practical. Re-sit scheduled with the 18 Dec classroom session.",
  },
  {
    id: "en10",
    reference: "TRN-2026-1191",
    ...person("e12"),
    courseId: "c-service",
    courseTitle: "Customer service excellence",
    courseType: "Skills",
    status: "Assigned",
    progress: 0,
    dueLabel: "15 Jan 2027",
    dueIso: "2027-01-15",
    assignedLabel: "08 Dec 2026",
    completedLabel: null,
    score: null,
    certificate: null,
    notes: "Follow-on after probation confirmation.",
  },
];

export const demoTrainingSessions: TrainingSession[] = [
  {
    id: "s1",
    courseId: "c-hse",
    courseTitle: "HSE Level 2",
    title: "HSE Level 2 — practical (Lagos)",
    dateLabel: "18 Dec 2026",
    dateIso: "2026-12-18",
    timeLabel: "09:00 – 16:00",
    location: "Lagos HQ training room",
    clientCompany: null,
    facilitator: "Ifeoma Daniels",
    capacity: 16,
    booked: 14,
    status: "Upcoming",
    notes: "Includes failed re-sits. PPE required.",
  },
  {
    id: "s2",
    courseId: "c-service",
    courseTitle: "Customer service excellence",
    title: "CX classroom — Ikeja cohort",
    dateLabel: "16 Dec 2026",
    dateIso: "2026-12-16",
    timeLabel: "10:00 – 15:00",
    location: "Ikeja Branch",
    clientCompany: "Summit Retail Group",
    facilitator: "Kemi Adewale",
    capacity: 12,
    booked: 9,
    status: "Upcoming",
    notes: "Day 2 of the Summit Retail customer programme.",
  },
  {
    id: "s3",
    courseId: "c-brightpath",
    courseTitle: "BrightPath site induction",
    title: "BrightPath VI walkthrough",
    dateLabel: "12 Dec 2026",
    dateIso: "2026-12-12",
    timeLabel: "08:00 – 12:00",
    location: "Victoria Island Site",
    clientCompany: "BrightPath Facilities",
    facilitator: "Tunde Balogun",
    capacity: 8,
    booked: 8,
    status: "Completed",
    notes: "All attendees signed the site access register.",
  },
  {
    id: "s4",
    courseId: "c-fire",
    courseTitle: "Fire marshal",
    title: "Fire marshal — Abuja Mall",
    dateLabel: "03 Dec 2026",
    dateIso: "2026-12-03",
    timeLabel: "09:00 – 14:00",
    location: "Abuja Mall",
    clientCompany: "Summit Retail Group",
    facilitator: "Lagos Safety Institute",
    capacity: 10,
    booked: 6,
    status: "Completed",
    notes: "Certificates issued same day.",
  },
  {
    id: "s5",
    courseId: "c-lead",
    courseTitle: "Site lead essentials",
    title: "Site lead coaching clinic",
    dateLabel: "14 Jan 2027",
    dateIso: "2027-01-14",
    timeLabel: "13:00 – 17:00",
    location: "Lagos HQ",
    clientCompany: null,
    facilitator: "Ada Okonkwo",
    capacity: 10,
    booked: 4,
    status: "Upcoming",
    notes: "For operations managers and nominated site leads.",
  },
  {
    id: "s6",
    courseId: "c-drive",
    courseTitle: "Defensive driving",
    title: "Harbor depot driving clinic",
    dateLabel: "22 Dec 2026",
    dateIso: "2026-12-22",
    timeLabel: "07:00 – 13:00",
    location: "Apapa Depot",
    clientCompany: "Harbor Logistics Ltd",
    facilitator: "Chinedu Obi",
    capacity: 6,
    booked: 0,
    status: "Cancelled",
    notes: "Course still in draft. Session cancelled pending client sign-off.",
  },
];

const CREATED_COURSES_KEY = "workvale_demo_training_courses";

export function loadCreatedCourses(): TrainingCourse[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(CREATED_COURSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TrainingCourse[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCreatedCourse(course: TrainingCourse) {
  const existing = loadCreatedCourses().filter((row) => row.id !== course.id);
  window.sessionStorage.setItem(
    CREATED_COURSES_KEY,
    JSON.stringify([course, ...existing]),
  );
}
