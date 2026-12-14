import type {
  ApiAppraisal,
  ApiAppraisalRecommendation,
  ApiAppraisalStatus,
  ApiAppraisalType,
  ApiGoalStatus,
  ApiPerformanceGoal,
  ApiReviewCycle,
  ApiReviewCycleStatus,
} from "@/lib/api";
import type {
  AppraisalRecommendation,
  AppraisalRecord,
  AppraisalStatus,
  AppraisalType,
  GoalStatus,
  PerformanceGoal,
  ReviewCycle,
  ReviewCycleStatus,
} from "@/lib/demo-performance";

const ACCENTS = [
  "#051C3D",
  "#08BB1E",
  "#2857FF",
  "#FF9500",
  "#7C3AED",
  "#0A7C66",
  "#DB2777",
];

export function accentForId(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash + id.charCodeAt(i) * (i + 1)) % ACCENTS.length;
  }
  return ACCENTS[hash] ?? ACCENTS[0];
}

const TYPE_LABEL: Record<ApiAppraisalType, AppraisalType> = {
  annual: "Annual",
  mid_year: "Mid-year",
  probation: "Probation",
  pip: "PIP",
  project_close_out: "Project close-out",
};

const TYPE_VALUE: Record<AppraisalType, ApiAppraisalType> = {
  Annual: "annual",
  "Mid-year": "mid_year",
  Probation: "probation",
  PIP: "pip",
  "Project close-out": "project_close_out",
};

const STATUS_LABEL: Record<ApiAppraisalStatus, AppraisalStatus> = {
  not_started: "Not started",
  self_review: "Self-review",
  supervisor_review: "Supervisor review",
  hr_calibration: "HR calibration",
  completed: "Completed",
  overdue: "Overdue",
};

const REC_LABEL: Record<ApiAppraisalRecommendation, AppraisalRecommendation> = {
  confirm_in_role: "Confirm in role",
  promote: "Promote",
  development_plan: "Development plan",
  pip: "PIP",
  end_deployment: "End deployment",
  pending: "Pending",
};

const REC_VALUE: Record<AppraisalRecommendation, ApiAppraisalRecommendation> = {
  "Confirm in role": "confirm_in_role",
  Promote: "promote",
  "Development plan": "development_plan",
  PIP: "pip",
  "End deployment": "end_deployment",
  Pending: "pending",
};

const GOAL_LABEL: Record<ApiGoalStatus, GoalStatus> = {
  on_track: "On track",
  at_risk: "At risk",
  behind: "Behind",
  completed: "Completed",
};

const GOAL_VALUE: Record<GoalStatus, ApiGoalStatus> = {
  "On track": "on_track",
  "At risk": "at_risk",
  Behind: "behind",
  Completed: "completed",
};

const CYCLE_LABEL: Record<ApiReviewCycleStatus, ReviewCycleStatus> = {
  draft: "Draft",
  active: "Active",
  closing: "Closing",
  closed: "Closed",
};

export type AppraisalView = AppraisalRecord & {
  reviewerUserId: string | null;
  /** Stored stage, never "overdue". */
  stage: ApiAppraisalStatus;
  canEdit: boolean;
  canReassign: boolean;
  allowedStatuses: ApiAppraisalStatus[];
};

export type GoalView = PerformanceGoal & {
  ownerUserId: string | null;
  canEdit: boolean;
  canReassign: boolean;
};

export type CycleView = ReviewCycle & {
  dueAt: string | null;
  acceptsAppraisals: boolean;
  nextStatuses: ApiReviewCycleStatus[];
};

export function mapAppraisal(row: ApiAppraisal): AppraisalView {
  return {
    ...row,
    type: TYPE_LABEL[row.type],
    status: STATUS_LABEL[row.status],
    recommendation: REC_LABEL[row.recommendation],
    accent: accentForId(row.employeeId),
    dueIso: row.dueAt ? row.dueAt.slice(0, 10) : "",
    submittedLabel: row.submittedLabel,
  };
}

export function mapGoal(row: ApiPerformanceGoal): GoalView {
  return {
    ...row,
    status: GOAL_LABEL[row.status],
    accent: accentForId(row.employeeId),
  };
}

export function mapCycle(row: ApiReviewCycle): CycleView {
  return {
    ...row,
    type: TYPE_LABEL[row.type],
    status: CYCLE_LABEL[row.status],
  };
}

export function appraisalStatusLabel(value: ApiAppraisalStatus) {
  return STATUS_LABEL[value];
}

export function cycleStatusLabel(value: ApiReviewCycleStatus) {
  return CYCLE_LABEL[value];
}

export function toApiType(value: AppraisalType) {
  return TYPE_VALUE[value];
}

export function toApiGoalStatus(value: GoalStatus) {
  return GOAL_VALUE[value];
}

export function toApiRecommendation(value: AppraisalRecommendation) {
  return REC_VALUE[value];
}