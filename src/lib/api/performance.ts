import { apiFetch } from "./client";

export type ApiAppraisalType =
  | "annual"
  | "mid_year"
  | "probation"
  | "pip"
  | "project_close_out";

export type ApiAppraisalStatus =
  | "not_started"
  | "self_review"
  | "supervisor_review"
  | "hr_calibration"
  | "completed"
  | "overdue";

export type ApiAppraisalRecommendation =
  | "confirm_in_role"
  | "promote"
  | "development_plan"
  | "pip"
  | "end_deployment"
  | "pending";

export type ApiGoalStatus = "on_track" | "at_risk" | "behind" | "completed";

export type ApiReviewCycleStatus = "draft" | "active" | "closing" | "closed";

export type ApiAppraisalCompetency = {
  name: string;
  score: number;
  max: number;
};

export type ApiAppraisal = {
  id: string;
  reference: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientCompany: string | null;
  cycleId: string;
  cycleName: string;
  type: ApiAppraisalType;
  status: ApiAppraisalStatus;
  /** Stored stage (never overdue). */
  stage: ApiAppraisalStatus;
  overallScore: number | null;
  recommendation: ApiAppraisalRecommendation;
  reviewer: string;
  reviewerUserId: string | null;
  dueAt: string | null;
  dueLabel: string;
  submittedAt: string | null;
  submittedLabel: string | null;
  summary: string;
  competencies: ApiAppraisalCompetency[];
  canEdit: boolean;
  canReassign: boolean;
  /** Stages the signed-in user may move this appraisal to (includes current). */
  allowedStatuses: ApiAppraisalStatus[];
};

export type ApiPerformanceGoal = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  jobTitle: string;
  clientCompany: string | null;
  title: string;
  description: string;
  progress: number;
  status: ApiGoalStatus;
  dueAt: string | null;
  dueLabel: string;
  owner: string;
  ownerUserId: string | null;
  canEdit: boolean;
  canReassign: boolean;
};

export type ApiReviewCycle = {
  id: string;
  name: string;
  type: ApiAppraisalType;
  status: ApiReviewCycleStatus;
  periodStart: string | null;
  periodEnd: string | null;
  periodLabel: string;
  dueAt: string | null;
  dueLabel: string;
  population: string;
  template: string;
  expectedCount: number;
  completedCount: number;
  acceptsAppraisals: boolean;
  nextStatuses: ApiReviewCycleStatus[];
};

export type ApiPerformanceSummary = {
  inReview: number;
  overdue: number;
  completed: number;
  average: number;
  total: number;
};

export async function getPerformanceSummary() {
  return apiFetch<ApiPerformanceSummary>(
    "/performance/summary",
    { method: "GET" },
    "Unable to load performance summary.",
  );
}

export async function listReviewCycles() {
  return apiFetch<{ items: ApiReviewCycle[] }>(
    "/performance/cycles",
    { method: "GET" },
    "Unable to load review cycles.",
  );
}

export async function createReviewCycle(payload: {
  name: string;
  type: ApiAppraisalType;
  status?: ApiReviewCycleStatus;
  periodStart?: string;
  periodEnd?: string;
  dueAt?: string;
  population?: string;
  template?: string;
}) {
  return apiFetch<ApiReviewCycle>(
    "/performance/cycles",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create review cycle.",
  );
}

export async function listAppraisals() {
  return apiFetch<{ items: ApiAppraisal[] }>(
    "/performance/appraisals",
    { method: "GET" },
    "Unable to load appraisals.",
  );
}

export type ApiPerformanceMember = {
  id: string;
  name: string;
  email: string;
  jobTitle: string | null;
};

/** Active company members who can review performance or own goals (HR only). */
export async function listPerformanceReviewers() {
  return apiFetch<{ items: ApiPerformanceMember[] }>(
    "/performance/reviewers",
    { method: "GET" },
    "Unable to load reviewers.",
  );
}

export async function updateReviewCycle(
  id: string,
  payload: { status: ApiReviewCycleStatus },
) {
  return apiFetch<ApiReviewCycle>(
    `/performance/cycles/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update review cycle.",
  );
}

export type ApiCycleReminderResult = {
  pending: number;
  reviewers: number;
  notified: number;
  skippedRecent: number;
  withoutReviewer: number;
};

export async function sendReviewCycleReminders(id: string) {
  return apiFetch<ApiCycleReminderResult>(
    `/performance/cycles/${id}/reminders`,
    { method: "POST" },
    "Unable to send reminders.",
  );
}

export async function createAppraisal(payload: {
  employeeId: string;
  cycleId: string;
  reviewerUserId: string;
  dueAt?: string;
  summary?: string;
}) {
  return apiFetch<ApiAppraisal>(
    "/performance/appraisals",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create appraisal.",
  );
}

export async function updateAppraisal(
  id: string,
  payload: {
    status?: ApiAppraisalStatus;
    overallScore?: number | null;
    recommendation?: ApiAppraisalRecommendation;
    reviewerUserId?: string;
    dueAt?: string | null;
    summary?: string;
    competencies?: ApiAppraisalCompetency[];
  },
) {
  return apiFetch<ApiAppraisal>(
    `/performance/appraisals/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update appraisal.",
  );
}

export async function listPerformanceGoals() {
  return apiFetch<{ items: ApiPerformanceGoal[] }>(
    "/performance/goals",
    { method: "GET" },
    "Unable to load goals.",
  );
}

export async function createPerformanceGoal(payload: {
  employeeId: string;
  title: string;
  description?: string;
  ownerUserId: string;
  dueAt?: string;
  progress?: number;
  status?: ApiGoalStatus;
}) {
  return apiFetch<ApiPerformanceGoal>(
    "/performance/goals",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create goal.",
  );
}

export async function updatePerformanceGoal(
  id: string,
  payload: { progress?: number; status?: ApiGoalStatus },
) {
  return apiFetch<ApiPerformanceGoal>(
    `/performance/goals/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update goal.",
  );
}
