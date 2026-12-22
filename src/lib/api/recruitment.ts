import { apiFetch, readErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody } from "./client";

export type ApiVacancyStatus =
  | "draft"
  | "open"
  | "interviewing"
  | "offer_out"
  | "filled"
  | "on_hold"
  | "closed";

export type ApiVacancyEmploymentType = "outsourced" | "internal";

export type ApiPipelineStage =
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "hired"
  | "rejected";

export type ApiVacancy = {
  id: string;
  reference: string;
  title: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientCompany: string | null;
  employmentType: ApiVacancyEmploymentType;
  status: ApiVacancyStatus;
  openings: number;
  filled: number;
  applicants: number;
  recruiter: string;
  postedAt: string | null;
  postedLabel: string;
  closeAt: string | null;
  closeLabel: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryRange: string;
  summary: string;
  requirements: string;
};

export type ApiPipelineCandidate = {
  id: string;
  candidateName: string;
  initials: string;
  vacancyId: string;
  vacancyTitle: string;
  clientId: string | null;
  clientCompany: string | null;
  stage: ApiPipelineStage;
  source: string;
  lastActivityAt: string;
  lastActivityLabel: string;
  score: number | null;
  notes: string;
  email: string | null;
  phone: string | null;
  coverLetter: string;
  cv: {
    fileName: string | null;
    mimeType: string | null;
    fileSize: number | null;
  } | null;
  /** Only on stage updates: whether the candidate was emailed. */
  candidateNotified?: boolean;
};

export type ApiCandidateSummary = {
  inPipeline: number;
  screening: number;
  offers: number;
  hired: number;
  rejected: number;
};

export type ApiCandidateClientFacet = {
  id: string | null;
  name: string;
};

export type ApiCandidateListResponse = {
  items: ApiPipelineCandidate[];
  sources: string[];
  clients: ApiCandidateClientFacet[];
  stats: ApiCandidateSummary;
};

export type ListCandidatesParams = {
  tab?: "all" | "active" | "offers" | "hired" | "rejected";
  stage?: ApiPipelineStage;
  source?: string;
  vacancyId?: string;
  clientId?: string;
  search?: string;
};

function toCandidateQuery(params?: ListCandidatesParams) {
  const query = new URLSearchParams();
  if (params?.tab && params.tab !== "all") query.set("tab", params.tab);
  if (params?.stage) query.set("stage", params.stage);
  if (params?.source) query.set("source", params.source);
  if (params?.vacancyId) query.set("vacancyId", params.vacancyId);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

export type ApiVacancySummary = {
  open: number;
  toFill: number;
  inPipeline: number;
  hired: number;
};

export async function getVacancySummary() {
  return apiFetch<ApiVacancySummary>(
    "/vacancies/summary",
    { method: "GET" },
    "Unable to load vacancy summary.",
  );
}

export async function listVacanciesApi() {
  return apiFetch<{ items: ApiVacancy[] }>(
    "/vacancies",
    { method: "GET" },
    "Unable to load vacancies.",
  );
}

export async function getVacancy(id: string) {
  return apiFetch<ApiVacancy>(
    `/vacancies/${id}`,
    { method: "GET" },
    "Unable to load vacancy.",
  );
}

export async function createVacancy(payload: {
  title: string;
  reference?: string;
  department: string;
  workLocation: string;
  employmentType: ApiVacancyEmploymentType;
  clientId?: string | null;
  status?: ApiVacancyStatus;
  openings: number;
  recruiter: string;
  closeAt?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  summary: string;
  requirements?: string;
}) {
  return apiFetch<ApiVacancy>(
    "/vacancies",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create vacancy.",
  );
}

export async function updateVacancy(
  id: string,
  payload: {
    title?: string;
    reference?: string;
    department?: string;
    workLocation?: string;
    employmentType?: ApiVacancyEmploymentType;
    clientId?: string | null;
    status?: ApiVacancyStatus;
    openings?: number;
    recruiter?: string;
    closeAt?: string | null;
    salaryMin?: number | null;
    salaryMax?: number | null;
    summary?: string;
    requirements?: string;
  },
) {
  return apiFetch<ApiVacancy>(
    `/vacancies/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update vacancy.",
  );
}

export async function listVacancyPipeline(params?: ListCandidatesParams) {
  return apiFetch<ApiCandidateListResponse>(
    `/vacancies/pipeline${toCandidateQuery(params)}`,
    { method: "GET" },
    "Unable to load hiring pipeline.",
  );
}

export async function getCandidateSummary() {
  return apiFetch<ApiCandidateSummary>(
    "/candidates/summary",
    { method: "GET" },
    "Unable to load candidate summary.",
  );
}

export async function listCandidates(params?: ListCandidatesParams) {
  return apiFetch<ApiCandidateListResponse>(
    `/candidates${toCandidateQuery(params)}`,
    { method: "GET" },
    "Unable to load candidates.",
  );
}

export async function getCandidate(id: string) {
  return apiFetch<ApiPipelineCandidate>(
    `/candidates/${id}`,
    { method: "GET" },
    "Unable to load candidate.",
  );
}

export async function createCandidate(payload: {
  vacancyId: string;
  candidateName: string;
  email?: string | null;
  phone?: string | null;
  stage?: ApiPipelineStage;
  source?: string;
  score?: number | null;
  notes?: string;
}) {
  return apiFetch<ApiPipelineCandidate>(
    "/candidates",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to add candidate.",
  );
}

export async function updateCandidate(
  id: string,
  payload: {
    candidateName?: string;
    email?: string | null;
    phone?: string | null;
    stage?: ApiPipelineStage;
    /** Email the candidate about the new stage. */
    notifyCandidate?: boolean;
    source?: string;
    score?: number | null;
    notes?: string;
  },
) {
  return apiFetch<ApiPipelineCandidate>(
    `/candidates/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update candidate.",
  );
}

export async function deleteCandidate(id: string) {
  return apiFetch<{ id: string }>(
    `/candidates/${id}`,
    { method: "DELETE" },
    "Unable to remove candidate.",
  );
}

export async function downloadCandidateCv(id: string, fileName: string) {
  const response = await sessionFetch(`/candidates/${id}/cv`, {
    method: "GET",
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to download CV."));
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type ApiCareersLink = {
  slug: string;
  /** Company careers page; a role's link is `${url}/${vacancyId}`. */
  url: string;
  /** False while the company or its recruitment module is inactive. */
  live: boolean;
};

export async function getCareersLink() {
  return apiFetch<ApiCareersLink>(
    "/vacancies/careers-link",
    { method: "GET" },
    "Unable to load careers page link.",
  );
}

export async function createPipelineCandidate(payload: {
  vacancyId: string;
  candidateName: string;
  email?: string | null;
  phone?: string | null;
  stage?: ApiPipelineStage;
  source?: string;
  score?: number | null;
  notes?: string;
}) {
  return apiFetch<ApiPipelineCandidate>(
    "/vacancies/pipeline",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to add candidate.",
  );
}

export async function updatePipelineCandidate(
  id: string,
  payload: {
    stage?: ApiPipelineStage;
    notifyCandidate?: boolean;
    source?: string;
    score?: number | null;
    notes?: string;
  },
) {
  return apiFetch<ApiPipelineCandidate>(
    `/vacancies/pipeline/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update pipeline.",
  );
}
