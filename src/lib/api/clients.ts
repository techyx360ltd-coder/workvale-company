import { apiFetch } from "./client";
import type { ApiPaginationMeta } from "./client";
import type { ApiContract } from "./contracts";

export type ApiClientStatus = "active" | "inactive" | "prospect";

export type ApiClientContractStatus =
  | "active"
  | "expiring_soon"
  | "ended"
  | "none";

export type ApiClient = {
  id: string;
  organisationId: string;
  name: string;
  slug: string;
  industry?: string | null;
  registrationNumber?: string | null;
  billingAddress?: string | null;
  operationalAddress?: string | null;
  status: ApiClientStatus;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
  city?: string | null;
  primaryContactName?: string | null;
  primaryContactEmail?: string | null;
  primaryContactPhone?: string | null;
  activeEmployees?: number;
  activeContracts?: number;
  contractStatus?: ApiClientContractStatus;
  contacts?: ApiClientContact[];
  contracts?: ApiContract[];
};

export type ApiClientContact = {
  id: string;
  clientId: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  title?: string | null;
  isPrimary?: boolean;
  isSupervisor?: boolean;
};

export type CreateClientPayload = {
  name: string;
  slug?: string;
  industry?: string;
  registrationNumber?: string;
  billingAddress?: string;
  operationalAddress?: string;
  status?: ApiClientStatus;
  notes?: string;
};

export type CreateClientContactPayload = {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  title?: string;
  isPrimary?: boolean;
  isSupervisor?: boolean;
};

export async function createClient(payload: CreateClientPayload) {
  return apiFetch<ApiClient>("/clients", {
    method: "POST",
    body: JSON.stringify(payload),
  }, "Unable to create client company.");
}

export async function addClientContact(
  clientId: string,
  payload: CreateClientContactPayload,
) {
  return apiFetch<ApiClientContact>(
    `/clients/${clientId}/contacts`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to add client contact.",
  );
}

/** Partial update; `null` clears email, phone or title. */
export type UpdateClientContactPayload = {
  firstName?: string;
  lastName?: string;
  email?: string | null;
  phone?: string | null;
  title?: string | null;
  isPrimary?: boolean;
  isSupervisor?: boolean;
};

export async function updateClientContact(
  clientId: string,
  contactId: string,
  payload: UpdateClientContactPayload,
) {
  return apiFetch<ApiClientContact>(
    `/clients/${clientId}/contacts/${contactId}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update client contact.",
  );
}

export async function deleteClientContact(clientId: string, contactId: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/clients/${clientId}/contacts/${contactId}`,
    { method: "DELETE" },
    "Unable to remove client contact.",
  );
}

export async function listClients(status?: ApiClientStatus) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetch<ApiClient[]>(
    `/clients${query}`,
    { method: "GET" },
    "Unable to load client companies.",
  );
}

export async function listClientsPage(params: {
  status?: ApiClientStatus;
  search?: string;
  page: number;
  limit: number;
}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search?.trim()) query.set("search", params.search.trim());
  query.set("page", String(params.page));
  query.set("limit", String(params.limit));
  return apiFetch<{ items: ApiClient[]; meta: ApiPaginationMeta }>(
    `/clients?${query.toString()}`,
    { method: "GET" },
    "Unable to load client companies.",
  );
}

export async function getClient(id: string) {
  return apiFetch<ApiClient>(
    `/clients/${id}`,
    { method: "GET" },
    "Unable to load client company.",
  );
}

export async function updateClient(
  id: string,
  payload: {
    name?: string;
    industry?: string;
    registrationNumber?: string;
    billingAddress?: string;
    operationalAddress?: string;
    status?: ApiClientStatus;
    notes?: string;
  },
) {
  return apiFetch<ApiClient>(
    `/clients/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update client company.",
  );
}

export async function listClientContacts(clientId: string) {
  return apiFetch<ApiClientContact[]>(
    `/clients/${clientId}/contacts`,
    { method: "GET" },
    "Unable to load client contacts.",
  );
}

export async function listClientContracts(clientId: string) {
  return apiFetch<ApiContract[]>(
    `/clients/${clientId}/contracts`,
    { method: "GET" },
    "Unable to load client contracts.",
  );
}
