import { apiFetch } from "./client";
import type { ApiOrgUser } from "./auth";

export type ApiCompanyOrganisation = {
  id: string;
  name: string;
  tradingName: string | null;
  slug: string;
  status: string;
  verificationStatus: string;
  email: string | null;
  phone: string | null;
  workspaceName: string | null;
  logoUrl: string | null;
  primaryColour: string | null;
  secondaryColour: string | null;
  subscriptionPlan: string | null;
  subscriptionStatus: string | null;
  employeesManaged: number;
};

/** Display-only identity of the signed-in user's own company (any member). */
export type ApiOrganisationBranding = {
  id: string;
  name: string;
  workspaceName: string | null;
  logoUrl: string | null;
  primaryColour: string | null;
  secondaryColour: string | null;
};

export async function getMyOrganisation() {
  return apiFetch<ApiOrganisationBranding>(
    "/organisations/me",
    { method: "GET" },
    "Unable to load company details.",
  );
}

export async function getOrganisation(id: string) {
  return apiFetch<ApiCompanyOrganisation>(
    `/organisations/${id}`,
    { method: "GET" },
    "Unable to load organisation.",
  );
}

export async function listOrgUsers() {
  return apiFetch<ApiOrgUser[]>(
    "/users",
    { method: "GET" },
    "Unable to load company members.",
  );
}

export type ApiCompanySettings = {
  kycApproved: boolean;
  information: {
    registeredName: string;
    tradingName: string;
    registrationNumber: string;
    businessType: string;
    industry: string;
    email: string;
    phone: string;
    website: string;
    country: string;
    state: string;
    city: string;
    address: string;
  };
  branding: {
    logoName: string;
    logoDataUrl: string;
    primaryColour: string;
    secondaryColour: string;
    displayName: string;
    website: string;
    welcomeMessage: string;
  };
  regional: {
    country: string;
    timeZone: string;
    currency: string;
    dateFormat: string;
    timeFormat: string;
    firstDayOfWeek: string;
  };
  employee: Record<string, unknown>;
  attendance: Record<string, unknown>;
  leave: Record<string, unknown>;
  payroll: Record<string, unknown>;
  billing: Record<string, unknown>;
  security: Record<string, unknown>;
  notifications: Record<string, Record<string, boolean>> | null;
  roles: { name: string; description: string }[];
  subscription: {
    currentPlan: string;
    status: string;
    billingCycle: string;
    employeeAllowance: string;
    employeeUsage: string;
    nextRenewalDate: string;
    subscriptionAmount: string;
  };
};

export async function getCompanySettings() {
  return apiFetch<ApiCompanySettings>(
    "/organisations/me/settings",
    { method: "GET" },
    "Unable to load company settings.",
  );
}

export async function updateCompanySettings(section: string, data: unknown) {
  return apiFetch<ApiCompanySettings>(
    "/organisations/me/settings",
    {
      method: "PATCH",
      body: JSON.stringify({ section, data: JSON.stringify(data) }),
    },
    "Unable to save company settings.",
  );
}

export type ApiOrganisationEntitlement = {
  planSlug: string | null;
  subscriptionStatus: string | null;
  modules: string[];
  planModules: string[];
  companyDisabledModules: string[];
  gatedModulesLocked: boolean;
  catalog: Array<{
    id: string;
    label: string;
    description: string;
    planGated: boolean;
    enabled: boolean;
  }>;
  limits?: {
    employeeAllowance: number;
    maxApiKeys: number;
    maxWebhooks: number;
  };
  usage?: {
    seatsUsed: number;
    apiKeysUsed: number;
    webhooksUsed: number;
  };
};

export async function getOrganisationEntitlements() {
  return apiFetch<ApiOrganisationEntitlement>(
    "/organisations/me/entitlements",
    { method: "GET" },
    "Unable to load entitlements.",
  );
}

export async function updateOrganisationEnabledModules(
  enabledModules: string[],
) {
  return apiFetch<ApiOrganisationEntitlement>(
    "/organisations/me/entitlements/modules",
    {
      method: "PATCH",
      body: JSON.stringify({ enabledModules }),
    },
    "Unable to update workspace modules.",
  );
}
