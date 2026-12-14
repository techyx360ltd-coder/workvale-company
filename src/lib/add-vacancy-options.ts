import type {
  JobVacancy,
  VacancyEmploymentType,
  VacancyStatus,
} from "@/lib/demo-vacancies";

export const addVacancySteps = [
  {
    id: 1,
    title: "Role details",
    description: "Title, type, and brief",
  },
  {
    id: 2,
    title: "Assignment & hiring",
    description: "Client, slots, and pay",
  },
  {
    id: 3,
    title: "Review",
    description: "Confirm and save",
  },
] as const;

export const vacancyPublishOptions: VacancyStatus[] = ["Draft", "Open"];

export const vacancyRecruiterOptions = [
  "Grace Mensah",
  "Ada Okonkwo",
  "Yemi Afolabi",
  "Chinedu Obi",
] as const;

export type AddVacancyFormState = {
  title: string;
  reference: string;
  department: string;
  employmentType: VacancyEmploymentType;
  summary: string;
  requirements: string;
  clientName: string;
  clientId: string;
  workLocation: string;
  openings: string;
  salaryMin: string;
  salaryMax: string;
  recruiter: string;
  closeDate: string;
  status: VacancyStatus;
};

export const initialAddVacancyForm: AddVacancyFormState = {
  title: "",
  reference: "",
  department: "",
  employmentType: "Outsourced",
  summary: "",
  requirements: "",
  clientName: "",
  clientId: "",
  workLocation: "",
  openings: "1",
  salaryMin: "",
  salaryMax: "",
  recruiter: "Grace Mensah",
  closeDate: "",
  status: "Draft",
};

function parseSalaryParts(range: string) {
  const matches = [...range.matchAll(/[\d,]+/g)].map((item) =>
    item[0].replace(/,/g, ""),
  );
  return {
    min: matches[0] ?? "",
    max: matches[1] ?? "",
  };
}

function parseCloseIso(label: string) {
  if (
    !label ||
    label === "—" ||
    label === "Not set" ||
    label === "Not published" ||
    label === "Open until filled"
  ) {
    return "";
  }
  const parsed = new Date(label);
  if (Number.isNaN(parsed.getTime())) return "";
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formFromVacancy(vacancy: JobVacancy): AddVacancyFormState {
  const salary = parseSalaryParts(vacancy.salaryRange);
  return {
    title: vacancy.title,
    reference: vacancy.reference,
    department: vacancy.department,
    employmentType: vacancy.employmentType,
    summary: vacancy.summary,
    requirements: vacancy.requirements,
    clientName: vacancy.clientCompany ?? "",
    clientId: vacancy.clientId ?? "",
    workLocation: vacancy.workLocation,
    openings: String(vacancy.openings),
    salaryMin:
      vacancy.salaryMin != null ? String(vacancy.salaryMin) : salary.min,
    salaryMax:
      vacancy.salaryMax != null ? String(vacancy.salaryMax) : salary.max,
    recruiter: vacancy.recruiter,
    closeDate: vacancy.closeAt ?? parseCloseIso(vacancy.closeLabel),
    status: vacancy.status,
  };
}
