import { apiFetch } from "./client";
import type { ApiPipelineStage, ApiVacancyStatus } from "./recruitment";

export type ApiAiFit = "strong" | "review" | "low";

export type ApiAiDraftKind =
  | "job_description"
  | "interview_kit"
  | "offer_outline"
  | "screening_note";

export type ApiAiDraftStatus = "ready" | "needs_review";

export type ApiAiMatch = {
  id: string;
  candidateName: string;
  initials: string;
  accent: string;
  vacancyId: string;
  vacancyTitle: string;
  clientCompany: string | null;
  stage: ApiPipelineStage;
  stageLabel: string;
  source: string;
  score: number;
  fit: ApiAiFit;
  fitLabel: string;
  reason: string;
  strengths: string[];
  gaps: string[];
  questions: string[];
  notes: string;
  scoredAt: string | null;
};

export type ApiAiDraft = {
  id: string;
  title: string;
  kind: ApiAiDraftKind;
  kindLabel: string;
  vacancyId: string | null;
  vacancyTitle: string;
  candidateId: string | null;
  candidateName: string | null;
  status: ApiAiDraftStatus;
  statusLabel: string;
  body: string;
  updatedAt: string;
  updatedLabel: string;
};

export type ApiAiVacancyOption = {
  id: string;
  title: string;
  clientCompany: string | null;
  status: ApiVacancyStatus;
  openings: number;
  hasCriteriaOverride?: boolean;
};

export async function listAiMatches(vacancyId?: string) {
  const query = vacancyId
    ? `?vacancyId=${encodeURIComponent(vacancyId)}`
    : "";
  return apiFetch<{
    items: ApiAiMatch[];
    vacancies: ApiAiVacancyOption[];
    stats: {
      roles: number;
      strong: number;
      review: number;
      low: number;
      total: number;
    };
  }>(`/recruitment-ai/matches${query}`, { method: "GET" }, "Unable to load AI shortlist.");
}

export async function runAiScoring(vacancyId?: string) {
  return apiFetch<{
    items: ApiAiMatch[];
    vacancies: ApiAiVacancyOption[];
    stats: {
      roles: number;
      strong: number;
      review: number;
      low: number;
      total: number;
    };
    scored: number;
  }>(
    "/recruitment-ai/score",
    {
      method: "POST",
      body: JSON.stringify(vacancyId ? { vacancyId } : {}),
    },
    "Unable to run scoring.",
  );
}

export async function listAiDrafts(params?: {
  vacancyId?: string;
  kind?: ApiAiDraftKind;
}) {
  const query = new URLSearchParams();
  if (params?.vacancyId) query.set("vacancyId", params.vacancyId);
  if (params?.kind) query.set("kind", params.kind);
  const suffix = query.toString() ? `?${query}` : "";
  return apiFetch<{
    items: ApiAiDraft[];
    stats: { total: number; ready: number; needsReview: number };
  }>(`/recruitment-ai/drafts${suffix}`, { method: "GET" }, "Unable to load drafts.");
}

export async function generateAiDraft(payload: {
  kind: ApiAiDraftKind;
  vacancyId: string;
  candidateId?: string;
  title?: string;
}) {
  return apiFetch<ApiAiDraft>(
    "/recruitment-ai/drafts",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to generate draft.",
  );
}

export async function updateAiDraft(
  id: string,
  payload: { title?: string; body?: string; status?: ApiAiDraftStatus },
) {
  return apiFetch<ApiAiDraft>(
    `/recruitment-ai/drafts/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update draft.",
  );
}

export async function deleteAiDraft(id: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/recruitment-ai/drafts/${id}`,
    { method: "DELETE" },
    "Unable to delete draft.",
  );
}

export async function applyAiDraft(id: string) {
  return apiFetch<{
    applied: "vacancy" | "candidate";
    vacancyId?: string;
    candidateId?: string;
    draft: ApiAiDraft;
  }>(
    `/recruitment-ai/drafts/${id}/apply`,
    { method: "POST" },
    "Unable to apply draft.",
  );
}

export async function askAiAssistant(payload: {
  prompt: string;
  vacancyId?: string;
  candidateId?: string;
}) {
  return apiFetch<{ text: string; draft: ApiAiDraft | null }>(
    "/recruitment-ai/assistant",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to reach the assistant.",
  );
}

export type ApiAiSignalMode = "off" | "auto" | "nice_to_have" | "must_have";
export type ApiAiVacancySignalMode = "inherit" | ApiAiSignalMode;

export type ApiAiSignalId =
  | "night"
  | "weekend"
  | "shift"
  | "id_check"
  | "experience"
  | "location"
  | "screening_notes"
  | "early_start";

export type ApiAiSignalDefinition = {
  id: ApiAiSignalId;
  label: string;
  description: string;
  mode: ApiAiSignalMode;
  vacancyKeywords: string[];
  candidateKeywords: string[];
  refuseKeywords: string[];
  matchBonus: number;
  missPenalty: number;
  strengthLabel: string;
  gapLabel: string;
  question: string;
};

export type ApiCompanyAiCriteria = {
  version: 1;
  baseScore: number;
  signals: ApiAiSignalDefinition[];
};

export type ApiVacancySignalOverride = {
  id: ApiAiSignalId;
  mode?: ApiAiVacancySignalMode;
  vacancyKeywords?: string[];
  candidateKeywords?: string[];
  refuseKeywords?: string[];
  matchBonus?: number;
  missPenalty?: number;
  strengthLabel?: string;
  gapLabel?: string;
  question?: string;
};

export type ApiVacancyAiCriteria = {
  inheritCompany: boolean;
  signals: ApiVacancySignalOverride[];
};

export type ApiAiModeOption = { value: string; label: string };

export async function getCompanyAiCriteria() {
  return apiFetch<{
    criteria: ApiCompanyAiCriteria;
    defaults: ApiCompanyAiCriteria;
    modeOptions: ApiAiModeOption[];
  }>(
    "/recruitment-ai/criteria",
    { method: "GET" },
    "Unable to load scoring criteria.",
  );
}

export async function updateCompanyAiCriteria(payload: {
  baseScore?: number;
  signals: ApiAiSignalDefinition[];
}) {
  return apiFetch<{
    criteria: ApiCompanyAiCriteria;
    defaults: ApiCompanyAiCriteria;
    modeOptions: ApiAiModeOption[];
  }>(
    "/recruitment-ai/criteria",
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to save scoring criteria.",
  );
}

export async function getVacancyAiCriteria(vacancyId: string) {
  return apiFetch<{
    vacancyId: string;
    vacancyTitle: string;
    override: ApiVacancyAiCriteria;
    company: ApiCompanyAiCriteria;
    resolved: {
      baseScore: number;
      source: "company" | "vacancy";
      signals: ApiAiSignalDefinition[];
      active: { id: string; label: string; mode: ApiAiSignalMode }[];
    };
    modeOptions: ApiAiModeOption[];
  }>(
    `/recruitment-ai/vacancies/${vacancyId}/criteria`,
    { method: "GET" },
    "Unable to load vacancy criteria.",
  );
}

export async function updateVacancyAiCriteria(
  vacancyId: string,
  payload: { inheritCompany?: boolean; signals?: ApiVacancySignalOverride[] },
) {
  return apiFetch<{
    vacancyId: string;
    vacancyTitle: string;
    override: ApiVacancyAiCriteria;
    company: ApiCompanyAiCriteria;
    resolved: {
      baseScore: number;
      source: "company" | "vacancy";
      signals: ApiAiSignalDefinition[];
      active: { id: string; label: string; mode: ApiAiSignalMode }[];
    };
    modeOptions: ApiAiModeOption[];
  }>(
    `/recruitment-ai/vacancies/${vacancyId}/criteria`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to save vacancy criteria.",
  );
}

export async function resetVacancyAiCriteria(vacancyId: string) {
  return apiFetch<{
    vacancyId: string;
    vacancyTitle: string;
    override: ApiVacancyAiCriteria;
    company: ApiCompanyAiCriteria;
    resolved: {
      baseScore: number;
      source: "company" | "vacancy";
      signals: ApiAiSignalDefinition[];
      active: { id: string; label: string; mode: ApiAiSignalMode }[];
    };
    modeOptions: ApiAiModeOption[];
  }>(
    `/recruitment-ai/vacancies/${vacancyId}/criteria`,
    { method: "DELETE" },
    "Unable to reset vacancy criteria.",
  );
}
