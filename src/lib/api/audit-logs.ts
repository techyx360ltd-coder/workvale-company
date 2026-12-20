import { apiFetch, readErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody, ApiPaginationMeta } from "./client";

export type ApiAuditLogItem = {
  id: string;
  action: string;
  title: string;
  detail: string | null;
  entityType: string | null;
  entityId: string | null;
  organisationId: string | null;
  organisationName: string | null;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export async function listTenantAuditLogs(params?: {
  search?: string;
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.action?.trim()) query.set("action", params.action.trim());
  if (params?.entityType?.trim()) query.set("entityType", params.entityType.trim());
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<{ items: ApiAuditLogItem[]; meta: ApiPaginationMeta }>(
    `/audit-logs${suffix}`,
    { method: "GET" },
    "Unable to load audit logs.",
  );
}

export async function downloadTenantAuditLogsCsv(params?: {
  search?: string;
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.action?.trim()) query.set("action", params.action.trim());
  if (params?.entityType?.trim()) query.set("entityType", params.entityType.trim());
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  const suffix = query.toString() ? `?${query.toString()}` : "";

  const response = await sessionFetch(`/audit-logs/export${suffix}`, {
    method: "GET",
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to export audit logs."));
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `workvale-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
