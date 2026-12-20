import { apiFetch } from "./client";

export type ApiLocation = {
  id: string;
  organisationId: string;
  clientId?: string | null;
  clientName?: string | null;
  name: string;
  code: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  address?: string | null;
  active: boolean;
  employeeCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateLocationPayload = {
  name: string;
  code?: string;
  clientId?: string;
  city?: string;
  state?: string;
  country?: string;
  address?: string;
};

export type UpdateLocationPayload = {
  name?: string;
  code?: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  address?: string | null;
  active?: boolean;
};

export async function createLocation(payload: CreateLocationPayload) {
  return apiFetch<ApiLocation>(
    "/locations",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create location.",
  );
}

export async function updateLocation(
  id: string,
  payload: UpdateLocationPayload,
) {
  return apiFetch<ApiLocation>(
    `/locations/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update location.",
  );
}

export type ApiDepartment = {
  id: string;
  organisationId: string;
  clientId?: string | null;
  clientName?: string | null;
  name: string;
  code: string;
  active: boolean;
  employeeCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateDepartmentPayload = {
  name: string;
  code?: string;
  clientId?: string;
};

export type UpdateDepartmentPayload = {
  name?: string;
  code?: string;
  active?: boolean;
};

export async function createDepartment(payload: CreateDepartmentPayload) {
  return apiFetch<ApiDepartment>(
    "/departments",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create department.",
  );
}

export async function updateDepartment(
  id: string,
  payload: UpdateDepartmentPayload,
) {
  return apiFetch<ApiDepartment>(
    `/departments/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update department.",
  );
}

export async function listDepartments(clientId?: string) {
  const query = clientId ? `?clientId=${encodeURIComponent(clientId)}` : "";
  return apiFetch<ApiDepartment[]>(
    `/departments${query}`,
    { method: "GET" },
    "Unable to load departments.",
  );
}

export async function listLocations(clientId?: string) {
  const query = clientId ? `?clientId=${encodeURIComponent(clientId)}` : "";
  return apiFetch<ApiLocation[]>(
    `/locations${query}`,
    { method: "GET" },
    "Unable to load locations.",
  );
}
