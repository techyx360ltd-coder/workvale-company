import { apiFetch } from "./client";
import type { ApiPaginationMeta } from "./client";

export type ApiEmployeeCategory = "internal" | "outsourced" | "candidate";
export type ApiEmployeeStatus = "active" | "inactive" | "terminated";
export type ApiEmployeeGender =
  | "male"
  | "female"
  | "other"
  | "prefer_not_to_say";

export type ApiEmployeeDeployment = {
  id: string;
  clientId: string;
  jobTitle?: string | null;
  status: string;
  client?: { id: string; name: string } | null;
  department?: { id: string; name: string } | null;
  location?: { id: string; name: string } | null;
};

export type ApiEmployeeListItem = {
  id: string;
  organisationId?: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  category: ApiEmployeeCategory;
  status: ApiEmployeeStatus | string;
  jobTitle?: string | null;
  qualification?: string | null;
  gender?: ApiEmployeeGender | null;
  nationality?: string | null;
  address?: string | null;
  dateOfBirth?: string | null;
  hireDate?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  notes?: string | null;
  onboardingStatus?: ApiOnboardingStatus | string | null;
  onboardingCorrectionNotes?: string | null;
  createdAt?: string;
  activeDeployment?: ApiEmployeeDeployment | null;
  deploymentCreated?: boolean;
};

export async function listEmployees(params?: {
  status?: ApiEmployeeStatus;
  category?: ApiEmployeeCategory;
  clientId?: string;
  undeployed?: boolean;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.category) query.set("category", params.category);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.undeployed) query.set("undeployed", "true");
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const qs = query.toString();
  return apiFetch<ApiEmployeeListItem[]>(
    `/employees${qs ? `?${qs}` : ""}`,
    { method: "GET" },
    "Unable to load employees.",
  );
}

export async function listEmployeesPage(params: {
  status?: ApiEmployeeStatus;
  category?: ApiEmployeeCategory;
  clientId?: string;
  undeployed?: boolean;
  search?: string;
  page: number;
  limit: number;
}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.category) query.set("category", params.category);
  if (params.clientId) query.set("clientId", params.clientId);
  if (params.undeployed) query.set("undeployed", "true");
  if (params.search?.trim()) query.set("search", params.search.trim());
  query.set("page", String(params.page));
  query.set("limit", String(params.limit));
  return apiFetch<{ items: ApiEmployeeListItem[]; meta: ApiPaginationMeta }>(
    `/employees?${query.toString()}`,
    { method: "GET" },
    "Unable to load employees.",
  );
}

export type ApiEmploymentArrangement =
  | "company"
  | "client"
  | "contractual"
  | "other";
export type ApiEmploymentType =
  | "full_time"
  | "part_time"
  | "contract"
  | "temporary";
export type ApiOnboardingStatus =
  | "draft"
  | "pending_onboarding"
  | "pending_review"
  | "completed";
export type ApiMaritalStatus =
  | "single"
  | "married"
  | "divorced"
  | "widowed"
  | "other";

export type CreateEmployeePayload = {
  employeeNumber?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  email?: string;
  phone?: string;
  alternativePhone?: string;
  category?: ApiEmployeeCategory;
  employmentArrangement?: ApiEmploymentArrangement;
  employmentType?: ApiEmploymentType;
  status?: ApiEmployeeStatus;
  onboardingStatus?: ApiOnboardingStatus;
  portalAccessEnabled?: boolean;
  jobTitle?: string;
  jobDescription?: string;
  grade?: string;
  costCentre?: string;
  qualification?: string;
  gender?: ApiEmployeeGender;
  maritalStatus?: ApiMaritalStatus;
  nationality?: string;
  country?: string;
  state?: string;
  city?: string;
  address?: string;
  photoUrl?: string;
  dateOfBirth?: string;
  hireDate?: string;
  probationEndDate?: string;
  confirmationDate?: string;
  employmentEndDate?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelationship?: string;
  emergencyContactAltPhone?: string;
  emergencyContactAddress?: string;
  compensationNotes?: string;
  notes?: string;
  clientId?: string;
  deploymentStartDate?: string;
  deploymentExpectedEndDate?: string;
  departmentId?: string;
  locationId?: string;
  supervisorContactId?: string;
  deploymentJobTitle?: string;
  deploymentNotes?: string;
};

export type ApiEmployeeCreated = ApiEmployeeListItem & {
  deploymentCreated?: boolean;
};

export async function createEmployee(payload: CreateEmployeePayload) {
  return apiFetch<ApiEmployeeCreated>(
    "/employees",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create employee.",
  );
}

export async function addEmployeeDocument(
  employeeId: string,
  payload: {
    type: string;
    name: string;
    fileKey?: string;
    mimeType?: string;
    fileSize?: number;
    notes?: string;
  },
) {
  return apiFetch<{ id: string }>(
    `/employees/${employeeId}/documents`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to attach employee document.",
  );
}

export async function getEmployee(id: string) {
  return apiFetch<ApiEmployeeListItem>(
    `/employees/${id}`,
    { method: "GET" },
    "Unable to load employee details.",
  );
}

export async function updateEmployee(
  id: string,
  payload: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    category?: ApiEmployeeCategory;
    status?: ApiEmployeeStatus;
    jobTitle?: string;
    qualification?: string;
    gender?: ApiEmployeeGender | null;
    nationality?: string;
    address?: string;
    dateOfBirth?: string | null;
    hireDate?: string | null;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    notes?: string;
  },
) {
  return apiFetch<ApiEmployeeListItem>(
    `/employees/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update employee.",
  );
}
