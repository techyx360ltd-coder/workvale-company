export type VacancyStatus =
  | "Draft"
  | "Open"
  | "Interviewing"
  | "Offer out"
  | "Filled"
  | "On hold"
  | "Closed";

export type VacancyEmploymentType = "Outsourced" | "Internal";

export type PipelineStage =
  | "Applied"
  | "Screening"
  | "Interview"
  | "Offer"
  | "Hired"
  | "Rejected";

export type VacanciesTab = "vacancies" | "pipeline";

export type JobVacancy = {
  id: string;
  reference: string;
  title: string;
  department: string;
  workLocation: string;
  clientCompany: string | null;
  employmentType: VacancyEmploymentType;
  status: VacancyStatus;
  openings: number;
  filled: number;
  applicants: number;
  recruiter: string;
  postedLabel: string;
  postedIso: string;
  closeLabel: string;
  salaryRange: string;
  summary: string;
  requirements: string;
  clientId?: string | null;
  closeAt?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
};

export type PipelineCandidate = {
  id: string;
  candidateName: string;
  initials: string;
  accent: string;
  vacancyId: string;
  vacancyTitle: string;
  clientId?: string | null;
  clientCompany: string | null;
  stage: PipelineStage;
  source: string;
  lastActivityLabel: string;
  score: number | null;
  notes: string;
  email?: string | null;
  phone?: string | null;
  coverLetter?: string;
  cv?: { fileName: string | null; fileSize: number | null } | null;
};

export const vacancyTabs: { id: VacanciesTab; label: string }[] = [
  { id: "vacancies", label: "Vacancies" },
  { id: "pipeline", label: "Pipeline" },
];

export const vacancyStatusOptions: VacancyStatus[] = [
  "Draft",
  "Open",
  "Interviewing",
  "Offer out",
  "Filled",
  "On hold",
  "Closed",
];

export const vacancyEmploymentOptions: VacancyEmploymentType[] = [
  "Outsourced",
  "Internal",
];

export const pipelineStageOptions: PipelineStage[] = [
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Hired",
  "Rejected",
];

export const candidateSourceOptions = [
  "Direct",
  "Careers page",
  "Walk-in",
  "Job board",
  "Referral",
  "LinkedIn",
  "Agency",
  "WhatsApp blast",
] as const;

export type CandidateQuickTab =
  | "all"
  | "active"
  | "offers"
  | "hired"
  | "rejected";

export const candidateQuickTabs: { id: CandidateQuickTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "offers", label: "Offers" },
  { id: "hired", label: "Hired" },
  { id: "rejected", label: "Rejected" },
];

export const demoVacancies: JobVacancy[] = [
  {
    id: "v1",
    reference: "JOB-2026-014",
    title: "Security Officer",
    department: "Security",
    workLocation: "Victoria Island Site",
    clientCompany: "BrightPath Facilities",
    employmentType: "Outsourced",
    status: "Interviewing",
    openings: 12,
    filled: 4,
    applicants: 31,
    recruiter: "Grace Mensah",
    postedLabel: "18 Nov 2026",
    postedIso: "2026-11-18",
    closeLabel: "20 Dec 2026",
    salaryRange: "₦95,000 – ₦110,000 / month",
    summary:
      "Night and day officers for BrightPath VI. Valid ID, prior site experience preferred.",
    requirements:
      "SSCE minimum. Physically fit. Night-shift availability. Client induction after offer.",
  },
  {
    id: "v2",
    reference: "JOB-2026-015",
    title: "Customer Service Officer",
    department: "Customer Experience",
    workLocation: "Ikeja Branch",
    clientCompany: "Summit Retail Group",
    employmentType: "Outsourced",
    status: "Open",
    openings: 8,
    filled: 2,
    applicants: 44,
    recruiter: "Grace Mensah",
    postedLabel: "02 Dec 2026",
    postedIso: "2026-12-02",
    closeLabel: "31 Dec 2026",
    salaryRange: "₦120,000 – ₦145,000 / month",
    summary:
      "Floor and till support for Summit Ikeja. Strong service recovery and weekend coverage.",
    requirements: "OND/HND. Retail or contact-centre experience. Fluent English.",
  },
  {
    id: "v3",
    reference: "JOB-2026-016",
    title: "Warehouse Associate",
    department: "Logistics",
    workLocation: "Apapa Depot",
    clientCompany: "Harbor Logistics Ltd",
    employmentType: "Outsourced",
    status: "Offer out",
    openings: 6,
    filled: 3,
    applicants: 19,
    recruiter: "Ada Okonkwo",
    postedLabel: "24 Nov 2026",
    postedIso: "2026-11-24",
    closeLabel: "18 Dec 2026",
    salaryRange: "₦105,000 – ₦125,000 / month",
    summary:
      "Picking, packing, and dock work at Harbor Apapa. HSE Level 2 required before first shift.",
    requirements: "SSCE. Able to lift 20kg. Prior warehouse or depot work.",
  },
  {
    id: "v4",
    reference: "JOB-2026-017",
    title: "Cleaner",
    department: "Facilities",
    workLocation: "Lekki Site",
    clientCompany: "BrightPath Facilities",
    employmentType: "Outsourced",
    status: "Open",
    openings: 10,
    filled: 0,
    applicants: 22,
    recruiter: "Yemi Afolabi",
    postedLabel: "08 Dec 2026",
    postedIso: "2026-12-08",
    closeLabel: "15 Jan 2027",
    salaryRange: "₦75,000 – ₦90,000 / month",
    summary:
      "Daily cleaning roster for BrightPath Lekki offices and common areas.",
    requirements: "Prior facilities experience. Day and evening shifts.",
  },
  {
    id: "v5",
    reference: "JOB-2026-018",
    title: "Recruitment Specialist",
    department: "Talent Acquisition",
    workLocation: "Lagos HQ",
    clientCompany: null,
    employmentType: "Internal",
    status: "Interviewing",
    openings: 1,
    filled: 0,
    applicants: 16,
    recruiter: "Ada Okonkwo",
    postedLabel: "28 Nov 2026",
    postedIso: "2026-11-28",
    closeLabel: "22 Dec 2026",
    salaryRange: "₦280,000 – ₦350,000 / month",
    summary:
      "Own volume hiring for outsourced security and facilities roles.",
    requirements: "3+ years agency or in-house TA. Comfortable with client SLAs.",
  },
  {
    id: "v6",
    reference: "JOB-2026-012",
    title: "Receptionist",
    department: "Front Desk",
    workLocation: "Abuja Mall",
    clientCompany: "Summit Retail Group",
    employmentType: "Outsourced",
    status: "Filled",
    openings: 2,
    filled: 2,
    applicants: 18,
    recruiter: "Grace Mensah",
    postedLabel: "10 Oct 2026",
    postedIso: "2026-10-10",
    closeLabel: "30 Nov 2026",
    salaryRange: "₦110,000 – ₦130,000 / month",
    summary: "Mall reception and visitor logs. Role filled after probation hires.",
    requirements: "OND. Front-desk or hospitality experience.",
  },
  {
    id: "v7",
    reference: "JOB-2026-019",
    title: "Driver",
    department: "Logistics",
    workLocation: "Apapa Depot",
    clientCompany: "Cedar Health Services",
    employmentType: "Outsourced",
    status: "On hold",
    openings: 3,
    filled: 0,
    applicants: 7,
    recruiter: "Chinedu Obi",
    postedLabel: "05 Dec 2026",
    postedIso: "2026-12-05",
    closeLabel: "20 Jan 2027",
    salaryRange: "₦130,000 – ₦160,000 / month",
    summary:
      "Clinic and depot runs. On hold pending client vehicle insurance confirmation.",
    requirements: "Valid Class E licence. Defensive driving certificate preferred.",
  },
  {
    id: "v8",
    reference: "JOB-2026-011",
    title: "Access Control Officer",
    department: "Security",
    workLocation: "Ajah Gatehouse",
    clientCompany: "Northgate Security",
    employmentType: "Outsourced",
    status: "Closed",
    openings: 20,
    filled: 15,
    applicants: 48,
    recruiter: "Yemi Afolabi",
    postedLabel: "02 Sep 2026",
    postedIso: "2026-09-02",
    closeLabel: "30 Oct 2026",
    salaryRange: "₦90,000 – ₦105,000 / month",
    summary: "Gatehouse coverage. Remaining slots cancelled after contract revision.",
    requirements: "Prior access-control experience. Night-shift roster.",
  },
  {
    id: "v9",
    reference: "JOB-2026-020",
    title: "Payroll Clerk",
    department: "Finance Support",
    workLocation: "Lagos HQ",
    clientCompany: null,
    employmentType: "Internal",
    status: "Draft",
    openings: 1,
    filled: 0,
    applicants: 0,
    recruiter: "Ada Okonkwo",
    postedLabel: "—",
    postedIso: "2026-12-13",
    closeLabel: "Not published",
    salaryRange: "₦220,000 – ₦260,000 / month",
    summary: "Support monthly payroll packs for outsourced populations.",
    requirements: "HND Accounting. Excel. NDPA training after start.",
  },
];

export const demoPipeline: PipelineCandidate[] = [
  {
    id: "p1",
    candidateName: "Hassan Bello",
    initials: "HB",
    accent: "#051C3D",
    vacancyId: "v1",
    vacancyTitle: "Security Officer",
    clientCompany: "BrightPath Facilities",
    stage: "Interview",
    source: "Walk-in",
    lastActivityLabel: "12 Dec 2026",
    score: 78,
    notes: "Night-shift preferred. Client supervisor interview booked.",
  },
  {
    id: "p2",
    candidateName: "Funke Adewale",
    initials: "FA",
    accent: "#08bb1e",
    vacancyId: "v2",
    vacancyTitle: "Customer Service Officer",
    clientCompany: "Summit Retail Group",
    stage: "Screening",
    source: "Job board",
    lastActivityLabel: "13 Dec 2026",
    score: 82,
    notes: "Retail experience at Shoprite. Weekend availability confirmed.",
  },
  {
    id: "p3",
    candidateName: "Peter Okon",
    initials: "PO",
    accent: "#2857FF",
    vacancyId: "v3",
    vacancyTitle: "Warehouse Associate",
    clientCompany: "Harbor Logistics Ltd",
    stage: "Offer",
    source: "Referral",
    lastActivityLabel: "11 Dec 2026",
    score: 71,
    notes: "Offer letter drafted. HSE booking pending.",
  },
  {
    id: "p4",
    candidateName: "Maryam Sule",
    initials: "MS",
    accent: "#7c3aed",
    vacancyId: "v5",
    vacancyTitle: "Recruitment Specialist",
    clientCompany: null,
    stage: "Interview",
    source: "LinkedIn",
    lastActivityLabel: "10 Dec 2026",
    score: 86,
    notes: "Second interview with Ada Okonkwo this week.",
  },
  {
    id: "p5",
    candidateName: "Chidi Nnamdi",
    initials: "CN",
    accent: "#d4921a",
    vacancyId: "v4",
    vacancyTitle: "Cleaner",
    clientCompany: "BrightPath Facilities",
    stage: "Applied",
    source: "WhatsApp blast",
    lastActivityLabel: "13 Dec 2026",
    score: null,
    notes: "Awaiting phone screen.",
  },
  {
    id: "p6",
    candidateName: "Amaka Nwosu",
    initials: "AN",
    accent: "#DB2777",
    vacancyId: "v6",
    vacancyTitle: "Receptionist",
    clientCompany: "Summit Retail Group",
    stage: "Hired",
    source: "Agency",
    lastActivityLabel: "04 Dec 2026",
    score: 84,
    notes: "Started 4 Dec. Fire marshal training complete.",
  },
  {
    id: "p7",
    candidateName: "Seyi Ajayi",
    initials: "SA",
    accent: "#1f9e8f",
    vacancyId: "v1",
    vacancyTitle: "Security Officer",
    clientCompany: "BrightPath Facilities",
    stage: "Rejected",
    source: "Walk-in",
    lastActivityLabel: "09 Dec 2026",
    score: 52,
    notes: "Did not meet night-shift availability.",
  },
  {
    id: "p8",
    candidateName: "Ruth Etim",
    initials: "RE",
    accent: "#e11d48",
    vacancyId: "v2",
    vacancyTitle: "Customer Service Officer",
    clientCompany: "Summit Retail Group",
    stage: "Offer",
    source: "Job board",
    lastActivityLabel: "12 Dec 2026",
    score: 88,
    notes: "Verbal offer accepted. Paperwork with HR.",
  },
  {
    id: "p9",
    candidateName: "Ikechukwu Obi",
    initials: "IO",
    accent: "#0A7C66",
    vacancyId: "v3",
    vacancyTitle: "Warehouse Associate",
    clientCompany: "Harbor Logistics Ltd",
    stage: "Screening",
    source: "Referral",
    lastActivityLabel: "08 Dec 2026",
    score: 64,
    notes: "Depot trial shift requested by Harbor supervisor.",
  },
];

const CREATED_VACANCIES_KEY = "workvale_demo_job_vacancies";

export function loadCreatedVacancies(): JobVacancy[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(CREATED_VACANCIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as JobVacancy[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCreatedVacancy(vacancy: JobVacancy) {
  const existing = loadCreatedVacancies().filter((row) => row.id !== vacancy.id);
  window.sessionStorage.setItem(
    CREATED_VACANCIES_KEY,
    JSON.stringify([vacancy, ...existing]),
  );
}

export function listVacancies(): JobVacancy[] {
  const created = loadCreatedVacancies();
  const overrides = new Map(created.map((row) => [row.id, row]));
  const extras = created.filter(
    (row) => !demoVacancies.some((item) => item.id === row.id),
  );
  return [
    ...extras,
    ...demoVacancies.map((row) => overrides.get(row.id) ?? row),
  ];
}

export function getVacancyById(id: string) {
  return listVacancies().find((row) => row.id === id) ?? null;
}
