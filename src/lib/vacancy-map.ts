import type {
  ApiPipelineCandidate,
  ApiPipelineStage,
  ApiVacancy,
  ApiVacancyEmploymentType,
  ApiVacancyStatus,
} from "@/lib/api";
import { accentForId } from "@/lib/performance-map";
import type {
  JobVacancy,
  PipelineCandidate,
  PipelineStage,
  VacancyEmploymentType,
  VacancyStatus,
} from "@/lib/demo-vacancies";

const STATUS_LABEL: Record<ApiVacancyStatus, VacancyStatus> = {
  draft: "Draft",
  open: "Open",
  interviewing: "Interviewing",
  offer_out: "Offer out",
  filled: "Filled",
  on_hold: "On hold",
  closed: "Closed",
};

const STATUS_VALUE: Record<VacancyStatus, ApiVacancyStatus> = {
  Draft: "draft",
  Open: "open",
  Interviewing: "interviewing",
  "Offer out": "offer_out",
  Filled: "filled",
  "On hold": "on_hold",
  Closed: "closed",
};

const TYPE_LABEL: Record<ApiVacancyEmploymentType, VacancyEmploymentType> = {
  outsourced: "Outsourced",
  internal: "Internal",
};

const TYPE_VALUE: Record<VacancyEmploymentType, ApiVacancyEmploymentType> = {
  Outsourced: "outsourced",
  Internal: "internal",
};

const STAGE_LABEL: Record<ApiPipelineStage, PipelineStage> = {
  applied: "Applied",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  rejected: "Rejected",
};

const STAGE_VALUE: Record<PipelineStage, ApiPipelineStage> = {
  Applied: "applied",
  Screening: "screening",
  Interview: "interview",
  Offer: "offer",
  Hired: "hired",
  Rejected: "rejected",
};

const NEXT_STAGE: Record<PipelineStage, PipelineStage | null> = {
  Applied: "Screening",
  Screening: "Interview",
  Interview: "Offer",
  Offer: "Hired",
  Hired: null,
  Rejected: null,
};

export function mapVacancy(row: ApiVacancy): JobVacancy {
  return {
    id: row.id,
    reference: row.reference,
    title: row.title,
    department: row.department,
    workLocation: row.workLocation,
    clientCompany: row.clientCompany,
    employmentType: TYPE_LABEL[row.employmentType],
    status: STATUS_LABEL[row.status],
    openings: row.openings,
    filled: row.filled,
    applicants: row.applicants,
    recruiter: row.recruiter,
    postedLabel: row.postedLabel,
    postedIso: row.postedAt ?? "",
    closeLabel: row.closeLabel,
    salaryRange: row.salaryRange,
    summary: row.summary,
    requirements: row.requirements,
    clientId: row.clientId,
    closeAt: row.closeAt,
    salaryMin: row.salaryMin,
    salaryMax: row.salaryMax,
  };
}

export function mapPipelineCandidate(row: ApiPipelineCandidate): PipelineCandidate {
  return {
    id: row.id,
    candidateName: row.candidateName,
    initials: row.initials,
    accent: accentForId(row.id),
    vacancyId: row.vacancyId,
    vacancyTitle: row.vacancyTitle,
    clientId: row.clientId,
    clientCompany: row.clientCompany,
    stage: STAGE_LABEL[row.stage],
    source: row.source,
    lastActivityLabel: row.lastActivityLabel,
    score: row.score,
    notes: row.notes,
    email: row.email ?? null,
    phone: row.phone ?? null,
    coverLetter: row.coverLetter ?? "",
    cv: row.cv
      ? { fileName: row.cv.fileName, fileSize: row.cv.fileSize }
      : null,
  };
}

export function toApiVacancyStatus(value: VacancyStatus) {
  return STATUS_VALUE[value];
}

export function toApiEmploymentType(value: VacancyEmploymentType) {
  return TYPE_VALUE[value];
}

export function toApiPipelineStage(value: PipelineStage) {
  return STAGE_VALUE[value];
}

export function nextPipelineStage(stage: PipelineStage) {
  return NEXT_STAGE[stage];
}
