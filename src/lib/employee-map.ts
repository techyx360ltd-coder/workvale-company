import type {
  ApiEmployeeCategory,
  ApiEmployeeListItem,
  ApiEmployeeStatus,
} from "@/lib/api";
import { accentForId } from "@/lib/performance-map";
import type {
  DeploymentState,
  EmployeeOnboardingStatus,
  EmployeeRecord,
  EmploymentCategory,
  EmploymentStatus,
} from "@/lib/demo-employees";

const CATEGORY_LABEL: Record<ApiEmployeeCategory, EmploymentCategory> = {
  internal: "Internal",
  outsourced: "Outsourced",
  candidate: "Candidate",
};

const STATUS_LABEL: Record<ApiEmployeeStatus, EmploymentStatus> = {
  active: "Active",
  inactive: "Inactive",
  terminated: "Terminated",
};

function initialsOf(firstName: string, lastName: string) {
  const first = firstName.trim()[0] ?? "";
  const last = lastName.trim()[0] ?? "";
  const value = `${first}${last}`.toUpperCase();
  return value || "EM";
}

function formatDateLabel(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function mapEmployee(row: ApiEmployeeListItem): EmployeeRecord {
  const deployment = row.activeDeployment ?? null;
  const category =
    CATEGORY_LABEL[row.category as ApiEmployeeCategory] ?? "Outsourced";
  const status =
    STATUS_LABEL[row.status as ApiEmployeeStatus] ?? "Inactive";
  const hireIso = row.hireDate?.slice(0, 10) ?? "";
  const createdIso =
    typeof row.createdAt === "string"
      ? row.createdAt.slice(0, 10)
      : hireIso;

  return {
    id: row.id,
    employeeId: row.employeeNumber,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email?.trim() || "—",
    phone: row.phone?.trim() || "—",
    initials: initialsOf(row.firstName, row.lastName),
    accent: accentForId(row.id),
    category,
    jobTitle: row.jobTitle?.trim() || deployment?.jobTitle?.trim() || "—",
    department: deployment?.department?.name?.trim() || "—",
    workLocation: deployment?.location?.name?.trim() || "—",
    clientCompany: deployment?.client?.name?.trim() || null,
    deploymentState: (deployment ? "Deployed" : "Undeployed") as DeploymentState,
    status,
    onboardingStatus: (row.onboardingStatus as EmployeeOnboardingStatus) ?? "completed",
    startDate: formatDateLabel(hireIso || createdIso),
    startDateIso: hireIso || createdIso,
    dateAdded: formatDateLabel(createdIso),
    dateAddedIso: createdIso,
  };
}

export function toApiEmployeeStatus(status: EmploymentStatus): ApiEmployeeStatus {
  if (status === "Active") return "active";
  if (status === "Terminated") return "terminated";
  return "inactive";
}
