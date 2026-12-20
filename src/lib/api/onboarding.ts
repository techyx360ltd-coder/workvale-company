import { apiFetch, publicApiFetch } from "./client";
import type { ApiEmployeeListItem } from "./employees";
import type { CloudinarySignedUpload } from "./files";

export type EmployeeOnboardingSession = {
  companyName: string;
  expiresAt: string;
  correctionNotes: string | null;
  employee: {
    id: string;
    employeeNumber: string;
    firstName: string;
    middleName?: string | null;
    lastName: string;
    gender?: string | null;
    dateOfBirth?: string | null;
    maritalStatus?: string | null;
    email?: string | null;
    phone?: string | null;
    alternativePhone?: string | null;
    nationality?: string | null;
    country?: string | null;
    state?: string | null;
    city?: string | null;
    address?: string | null;
    photoUrl?: string | null;
    emergencyContactName?: string | null;
    emergencyContactPhone?: string | null;
    emergencyContactRelationship?: string | null;
    emergencyContactAltPhone?: string | null;
    emergencyContactAddress?: string | null;
    compensationNotes?: string | null;
    onboardingStatus?: string;
  };
  documents: { id: string; type: string; name: string; fileKey?: string | null }[];
};

export async function getEmployeeOnboarding(token: string) {
  return publicApiFetch<EmployeeOnboardingSession>(
    `/employee-onboarding/${encodeURIComponent(token)}`,
    { method: "GET" },
    "Unable to load onboarding form.",
  );
}

export async function submitEmployeeOnboarding(
  token: string,
  payload: Record<string, unknown>,
) {
  return publicApiFetch<{ message: string; status: string }>(
    `/employee-onboarding/${encodeURIComponent(token)}/submit`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to submit onboarding.",
  );
}

export async function signEmployeeOnboardingUpload(
  token: string,
  purpose: "image" | "document" = "image",
) {
  return publicApiFetch<CloudinarySignedUpload>(
    `/employee-onboarding/${encodeURIComponent(token)}/cloudinary-sign`,
    { method: "POST", body: JSON.stringify({ purpose }) },
    "Unable to prepare upload.",
  );
}

export async function sendEmployeeOnboardingInvite(employeeId: string) {
  return apiFetch<{
    inviteUrl: string;
    expiresAt: string;
    emailSent: boolean;
  }>(
    `/employees/${employeeId}/onboarding-invite`,
    { method: "POST", body: JSON.stringify({}) },
    "Unable to send onboarding invite.",
  );
}

export async function requestEmployeeOnboardingCorrections(
  employeeId: string,
  message: string,
) {
  return apiFetch<{
    inviteUrl: string;
    correctionNotes: string;
    onboardingStatus: string;
  }>(
    `/employees/${employeeId}/onboarding-corrections`,
    { method: "POST", body: JSON.stringify({ message }) },
    "Unable to request corrections.",
  );
}

export async function completeEmployeeOnboarding(employeeId: string) {
  return apiFetch<ApiEmployeeListItem>(
    `/employees/${employeeId}/onboarding-complete`,
    { method: "POST", body: JSON.stringify({}) },
    "Unable to complete onboarding.",
  );
}
