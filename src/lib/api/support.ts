import { apiFetch, readErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody } from "./client";

export type ApiSupportTicketType = "support" | "complaint";

export type ApiSupportTicketStatus =
  | "open"
  | "in_progress"
  | "waiting_on_company"
  | "resolved"
  | "closed";

export type ApiSupportTicketPriority = "low" | "medium" | "high" | "urgent";

export type ApiSupportTicketCategory =
  | "billing"
  | "access"
  | "verification"
  | "technical"
  | "account"
  | "other";

export type ApiSupportTicketAttachment = {
  fileName: string;
  mimeType: string | null;
  fileSize: number | null;
  downloadPath: string;
};

export type ApiSupportTicketNote = {
  id: string;
  authorName: string;
  body: string;
  internal: boolean;
  fromCompany: boolean;
  createdAt: string;
  attachment: ApiSupportTicketAttachment | null;
};

export type ApiSupportTicket = {
  id: string;
  reference: string;
  type: ApiSupportTicketType;
  subject: string;
  description: string;
  status: ApiSupportTicketStatus;
  priority: ApiSupportTicketPriority;
  category: ApiSupportTicketCategory;
  organisationId: string;
  organisationName: string | null;
  requesterName: string;
  requesterEmail: string;
  assigneeUserId: string | null;
  assigneeName: string | null;
  createdAt: string;
  updatedAt: string;
  notes: ApiSupportTicketNote[];
};

export type ApiCompanySupportTicketStats = {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
};

export type ListCompanySupportTicketsResponse = {
  items: ApiSupportTicket[];
  stats: ApiCompanySupportTicketStats;
};

export type CreateCompanySupportTicketPayload = {
  subject: string;
  description: string;
  priority?: ApiSupportTicketPriority;
  category?: ApiSupportTicketCategory;
};

export async function listCompanySupportTickets() {
  return apiFetch<ListCompanySupportTicketsResponse>(
    "/support-tickets",
    { method: "GET" },
    "Unable to load support requests.",
  );
}

export async function createCompanySupportTicket(
  payload: CreateCompanySupportTicketPayload,
) {
  return apiFetch<ApiSupportTicket>(
    "/support-tickets",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to submit support request.",
  );
}

export async function getCompanySupportTicket(id: string) {
  return apiFetch<ApiSupportTicket>(
    `/support-tickets/${id}`,
    { method: "GET" },
    "Unable to load support request.",
  );
}

export async function addCompanySupportTicketNote(
  id: string,
  payload: { body?: string; attachment?: File | null },
) {
  const form = new FormData();
  if (payload.body?.trim()) form.append("body", payload.body.trim());
  if (payload.attachment) form.append("attachment", payload.attachment);

  return apiFetch<ApiSupportTicket>(
    `/support-tickets/${id}/notes`,
    {
      method: "POST",
      body: form,
    },
    "Unable to send reply.",
  );
}

export async function downloadCompanySupportAttachment(
  downloadPath: string,
  fileName: string,
) {
  const response = await sessionFetch(downloadPath, { method: "GET" });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(
      readErrorMessage(data, "Unable to download attachment."),
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
