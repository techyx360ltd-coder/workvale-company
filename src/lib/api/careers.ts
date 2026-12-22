import { API_BASE, publicApiFetch, readErrorMessage } from "./client";
import type { ApiErrorBody } from "./client";

export type CareersCompany = {
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColour: string | null;
  website: string | null;
  industry: string | null;
  location: string | null;
};

export type CareersVacancy = {
  id: string;
  reference: string;
  title: string;
  department: string;
  workLocation: string;
  openings: number;
  postedAt: string | null;
  closeAt: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  summary: string;
  requirements: string;
};

export function getCareersCompany(slug: string) {
  return publicApiFetch<{ company: CareersCompany; vacancies: CareersVacancy[] }>(
    `/careers/${encodeURIComponent(slug)}`,
    { method: "GET" },
    "This careers page is not available.",
  );
}

export function getCareersVacancy(slug: string, vacancyId: string) {
  return publicApiFetch<{ company: CareersCompany; vacancy: CareersVacancy }>(
    `/careers/${encodeURIComponent(slug)}/vacancies/${encodeURIComponent(vacancyId)}`,
    { method: "GET" },
    "This role is no longer accepting applications.",
  );
}

export type CareersApplication = {
  fullName: string;
  email: string;
  phone: string;
  coverLetter: string;
  cv: File;
  /** Honeypot; always empty for real applicants. */
  website: string;
};

export async function applyToVacancy(
  slug: string,
  vacancyId: string,
  application: CareersApplication,
) {
  const body = new FormData();
  body.set("fullName", application.fullName);
  body.set("email", application.email);
  body.set("phone", application.phone);
  if (application.coverLetter) body.set("coverLetter", application.coverLetter);
  if (application.website) body.set("website", application.website);
  body.set("cv", application.cv);

  const response = await fetch(
    `${API_BASE}/careers/${encodeURIComponent(slug)}/vacancies/${encodeURIComponent(vacancyId)}/apply`,
    { method: "POST", body },
  );
  const data = (await response.json().catch(() => null)) as
    | { companyName: string; roleTitle: string }
    | ApiErrorBody
    | null;
  if (!response.ok) {
    throw new Error(
      response.status === 429
        ? "Too many applications from this network. Please try again in a few minutes."
        : readErrorMessage(data as ApiErrorBody | null, "Unable to submit your application."),
    );
  }
  return data as { companyName: string; roleTitle: string };
}

export function formatCareersSalary(min: number | null, max: number | null) {
  const naira = (value: number) => `₦${value.toLocaleString("en-NG")}`;
  if (min != null && max != null) return `${naira(min)} to ${naira(max)} / month`;
  if (min != null) return `From ${naira(min)} / month`;
  if (max != null) return `Up to ${naira(max)} / month`;
  return null;
}

export function formatCareersDate(value: string | null) {
  if (!value) return null;
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
