import { apiFetch } from "./client";

export type ApiContractStatus =
  | "draft"
  | "active"
  | "expired"
  | "terminated";

export type ApiContractDisplayStatus =
  | ApiContractStatus
  | "expiring_soon";

export type ApiContract = {
  id: string;
  organisationId: string;
  clientId: string;
  clientName?: string | null;
  reference?: string;
  title: string;
  contractType?: string | null;
  status: ApiContractStatus;
  displayStatus?: ApiContractDisplayStatus;
  startDate: string;
  endDate?: string | null;
  renewalDate?: string | null;
  employeeCount?: number | null;
  deployedCount?: number;
  serviceFee?: string | null;
  billingCurrency?: string;
  paymentTerms?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateContractPayload = {
  title: string;
  contractType?: string;
  status?: ApiContractStatus;
  startDate: string;
  endDate?: string;
  renewalDate?: string;
  employeeCount?: number;
  serviceFee?: string;
  billingCurrency?: string;
  paymentTerms?: string;
  notes?: string;
};

export type UpdateContractPayload = Partial<CreateContractPayload>;

export async function listContracts(params?: {
  status?: ApiContractStatus;
  clientId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{
    items: ApiContract[];
    stats: {
      total: number;
      active: number;
      expiringSoon: number;
      draft: number;
      expired: number;
      terminated: number;
      contractedHeadcount: number;
    };
  }>(`/contracts${suffix}`, { method: "GET" }, "Unable to load contracts.");
}

export async function getContract(id: string) {
  return apiFetch<ApiContract>(
    `/contracts/${id}`,
    { method: "GET" },
    "Unable to load contract.",
  );
}

export async function updateContract(
  id: string,
  payload: UpdateContractPayload,
) {
  return apiFetch<ApiContract>(
    `/contracts/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update contract.",
  );
}

export type ApiContractRenewalBucket = "overdue" | "due_soon" | "upcoming";
export type ApiContractRenewalReason = "renewal" | "expiration";

export type ApiContractRenewal = ApiContract & {
  bucket: ApiContractRenewalBucket;
  reason: ApiContractRenewalReason;
  daysRemaining: number;
  daysLabel: string;
  focusDate: string | null;
};

export async function listContractRenewals() {
  return apiFetch<{
    overdue: ApiContractRenewal[];
    dueSoon: ApiContractRenewal[];
    upcoming: ApiContractRenewal[];
    stats: {
      overdue: number;
      dueSoon: number;
      upcoming: number;
      attention: number;
    };
  }>("/contracts/renewals", { method: "GET" }, "Unable to load renewals.");
}

export async function notifyContractRenewals() {
  return apiFetch<{ notified: number; reviewed: number }>(
    "/contracts/renewals/notify",
    { method: "POST" },
    "Unable to send renewal notifications.",
  );
}

export async function createContract(
  clientId: string,
  payload: CreateContractPayload,
) {
  return apiFetch<ApiContract>(
    `/clients/${clientId}/contracts`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create contract.",
  );
}

export type ApiDeploymentStatus = "active" | "ended";

export type ApiDeployment = {
  id: string;
  organisationId: string;
  employeeId: string;
  employeeName: string;
  employeeNumber: string;
  clientId: string;
  clientName: string;
  departmentId: string | null;
  departmentName: string | null;
  locationId: string | null;
  locationName: string | null;
  supervisorContactId: string | null;
  supervisorName: string | null;
  jobTitle: string | null;
  status: ApiDeploymentStatus;
  startDate: string;
  endDate: string | null;
  expectedEndDate: string | null;
  billingRate: string | null;
  salaryAmount: string | null;
  notes: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export async function listDeployments(params?: {
  employeeId?: string;
  clientId?: string;
  status?: ApiDeploymentStatus;
}) {
  const query = new URLSearchParams();
  if (params?.employeeId) query.set("employeeId", params.employeeId);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.status) query.set("status", params.status);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{
    items: ApiDeployment[];
    stats: { total: number; active: number; ended: number };
  }>(
    `/deployments${suffix}`,
    { method: "GET" },
    "Unable to load deployments.",
  );
}

export async function createDeployment(payload: {
  employeeId: string;
  clientId: string;
  departmentId?: string;
  locationId?: string;
  supervisorContactId?: string;
  jobTitle?: string;
  startDate: string;
  expectedEndDate?: string;
  billingRate?: string;
  salaryAmount?: string;
  notes?: string;
}) {
  return apiFetch<ApiDeployment>(
    "/deployments",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create deployment.",
  );
}

export async function endDeployment(
  id: string,
  payload: { endDate: string; notes?: string },
) {
  return apiFetch<ApiDeployment>(
    `/deployments/${id}/end`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to end deployment.",
  );
}

export async function reassignDeployment(
  id: string,
  payload: {
    clientId: string;
    departmentId?: string;
    locationId?: string;
    supervisorContactId?: string;
    jobTitle?: string;
    startDate: string;
    expectedEndDate?: string;
    billingRate?: string;
    salaryAmount?: string;
    notes?: string;
  },
) {
  return apiFetch<{
    endedDeployment: ApiDeployment;
    newDeployment: ApiDeployment;
  }>(
    `/deployments/${id}/reassign`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to reassign deployment.",
  );
}
