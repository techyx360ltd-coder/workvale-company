import { apiFetch } from "./client";

export type ApiCompanyPermission = {
  id: string;
  label: string;
  description: string;
  group: string;
};

export type ApiCompanyRole = {
  id: string;
  code: string;
  name: string;
  description: string;
  kind: "system" | "custom";
  status: "active" | "inactive";
  memberCount: number;
  permissionIds: string[];
  updatedAt: string;
};

export type ApiCompanyStaff = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string | null;
  roleId: string | null;
  roleCode: string | null;
  roleName: string;
  status: "active" | "invited" | "suspended";
  lastActive: string | null;
  invitedAt: string;
  pendingInviteId: string | null;
  isSelf: boolean;
};

export async function getCompanyPermissionCatalog() {
  return apiFetch<{
    groups: { id: string; label: string }[];
    items: ApiCompanyPermission[];
  }>("/company/permissions", { method: "GET" }, "Unable to load permissions.");
}

export async function listCompanyRoles() {
  return apiFetch<{
    items: ApiCompanyRole[];
    stats: {
      total: number;
      system: number;
      custom: number;
      active: number;
      assigned: number;
    };
  }>("/company/roles", { method: "GET" }, "Unable to load roles.");
}

export async function createCompanyRole(payload: {
  name: string;
  description?: string;
  permissionCodes: string[];
}) {
  return apiFetch<ApiCompanyRole>(
    "/company/roles",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create role.",
  );
}

export async function updateCompanyRole(
  id: string,
  payload: {
    name?: string;
    description?: string;
    status?: "active" | "inactive";
    permissionCodes?: string[];
  },
) {
  return apiFetch<ApiCompanyRole>(
    `/company/roles/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update role.",
  );
}

export async function deleteCompanyRole(id: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/company/roles/${id}`,
    { method: "DELETE" },
    "Unable to delete role.",
  );
}

export async function listCompanyStaff() {
  return apiFetch<{
    items: ApiCompanyStaff[];
    stats: { total: number; active: number; invited: number; suspended: number };
  }>("/company/staff", { method: "GET" }, "Unable to load staff.");
}

export async function updateCompanyStaff(
  id: string,
  payload: { roleId?: string; status?: "active" | "disabled" },
) {
  return apiFetch<ApiCompanyStaff>(
    `/company/staff/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update staff access.",
  );
}

/** `role` is the role code (system or this company's custom role). */
export async function inviteCompanyStaff(payload: {
  email: string;
  role: string;
  firstName?: string;
  lastName?: string;
}) {
  return apiFetch<{ id: string; email: string; role: string; status: string }>(
    "/users/invites",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to send invite.",
  );
}

export async function resendStaffInvite(inviteId: string) {
  return apiFetch<{ id: string; email: string; status: string }>(
    `/users/invites/${inviteId}/resend`,
    { method: "POST" },
    "Unable to resend invite.",
  );
}
