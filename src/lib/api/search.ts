import { apiFetch } from "./client";

export type GlobalSearchHit = {
  id: string;
  type: "employee" | "client" | "vacancy";
  title: string;
  subtitle: string;
  status?: string;
  href: string;
};

export type GlobalSearchResponse = {
  q: string;
  employees: GlobalSearchHit[];
  clients: GlobalSearchHit[];
  vacancies: GlobalSearchHit[];
};

export async function globalSearch(q: string, limit = 8) {
  const query = new URLSearchParams({
    q: q.trim(),
    limit: String(limit),
  });
  return apiFetch<GlobalSearchResponse>(
    `/search?${query.toString()}`,
    { method: "GET" },
    "Unable to search.",
  );
}
