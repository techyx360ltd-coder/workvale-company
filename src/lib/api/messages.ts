import { apiFetch } from "./client";

export type ApiInboxAnnouncementPriority = "info" | "important" | "critical";

export type ApiInboxAnnouncementChannel =
  | "in_app"
  | "email"
  | "in_app_and_email";

export type ApiInboxAnnouncement = {
  id: string;
  title: string;
  summary: string;
  body: string;
  priority: ApiInboxAnnouncementPriority;
  channel: ApiInboxAnnouncementChannel;
  authorName: string | null;
  publishAt: string | null;
  expiresAt: string | null;
};

export type ListAnnouncementInboxResponse = {
  items: ApiInboxAnnouncement[];
};

export type ApiChatMessage = {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  sentAt: string;
  sentAtLabel: string;
};

export type ApiConversationInboxItem = {
  id: string;
  kind: "direct" | "group";
  title: string;
  participantUserIds: string[];
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};

export type ApiConversationDetail = ApiConversationInboxItem & {
  participantReadAt?: Record<string, string | null>;
  messages: ApiChatMessage[];
};

export type ListConversationsResponse = {
  items: ApiConversationInboxItem[];
};

export async function listConversations() {
  return apiFetch<ListConversationsResponse>(
    "/conversations",
    { method: "GET" },
    "Unable to load conversations.",
  );
}

export async function getConversation(id: string) {
  return apiFetch<ApiConversationDetail>(
    `/conversations/${id}`,
    { method: "GET" },
    "Unable to load conversation.",
  );
}

export async function createDirectConversation(otherUserId: string) {
  return apiFetch<ApiConversationDetail>(
    "/conversations",
    {
      method: "POST",
      body: JSON.stringify({ kind: "direct", otherUserId }),
    },
    "Unable to start conversation.",
  );
}

export async function sendConversationMessage(
  conversationId: string,
  body: string,
) {
  return apiFetch<ApiConversationDetail>(
    `/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    },
    "Unable to send message.",
  );
}

export async function markConversationRead(conversationId: string) {
  return apiFetch<{ conversationId: string; readAt: string }>(
    `/conversations/${conversationId}/read`,
    { method: "POST" },
    "Unable to mark conversation read.",
  );
}

export async function sendConversationTyping(
  conversationId: string,
  isTyping: boolean,
) {
  return apiFetch<{ ok: boolean }>(
    `/conversations/${conversationId}/typing`,
    {
      method: "POST",
      body: JSON.stringify({ isTyping }),
    },
    "Unable to send typing status.",
  );
}

export async function listAnnouncementInbox() {
  return apiFetch<ListAnnouncementInboxResponse>(
    "/announcements/inbox",
    { method: "GET" },
    "Unable to load announcements.",
  );
}
