import type {
  AuthMeResponse,
  ApiOrganisationBranding,
  ApiOrganisationEntitlement,
} from "@/lib/api";

const ROLE_LABELS: Record<string, string> = {
  org_owner: "Org Owner",
  hr_manager: "HR Manager",
  operations_manager: "Operations Manager",
  payroll_officer: "Payroll Officer",
  client_administrator: "Client Administrator",
  client_supervisor: "Client Supervisor",
  employee: "Employee",
};

export function displayName(user: {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}) {
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return full || user.email || "User";
}

export function firstNameOf(user: {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}) {
  if (user.firstName?.trim()) return user.firstName.trim();
  const name = displayName(user);
  return name.split(/\s+/)[0] ?? name;
}

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "WV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function roleLabel(roles: string[] | undefined) {
  const first = roles?.[0];
  if (!first) return "Team member";
  return ROLE_LABELS[first] ?? first.replace(/_/g, " ");
}

export type CompanySession = {
  user: AuthMeResponse;
  organisation: ApiOrganisationBranding | null;
  entitlement: ApiOrganisationEntitlement | null;
};

export function organisationLabel(organisation: ApiOrganisationBranding | null) {
  return organisation?.name ?? "Your company";
}

export function workspaceLabel(organisation: ApiOrganisationBranding | null) {
  return (
    organisation?.workspaceName?.trim() ||
    (organisation?.name ? `${organisation.name} workspace` : "Workspace")
  );
}