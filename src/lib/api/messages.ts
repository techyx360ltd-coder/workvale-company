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

export type ApiChatAttachment = {
  url: string;
  name: string;
  mimeType: string;
  bytes: number;
};

export type ApiChatMessage = {
  id: string;
  kind?: "user" | "system";
  senderId: string;
  senderName: string;
  body: string;
  sentAt: string;
  sentAtLabel: string;
  editedAt?: string | null;
  deletedAt?: string | null;
  pinnedAt?: string | null;
  pinnedByUserId?: string | null;
  replyToMessageId?: string | null;
  replyTo?: {
    id: string;
    senderName: string;
    body: string;
    deletedAt: string | null;
  } | null;
  reactions?: Record<string, string[]>;
  attachments?: ApiChatAttachment[];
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
  createdByUserId?: string | null;
  canManage?: boolean;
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

export async function createGroupConversation(
  title: string,
  participantUserIds: string[],
) {
  return apiFetch<ApiConversationDetail>(
    "/conversations",
    {
      method: "POST",
      body: JSON.stringify({ kind: "group", title, participantUserIds }),
    },
    "Unable to create group chat.",
  );
}

export async function sendConversationMessage(
  conversationId: string,
  body: string,
  options?: {
    replyToMessageId?: string;
    attachments?: ApiChatAttachment[];
  },
) {
  return apiFetch<ApiConversationDetail>(
    `/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({
        body,
        ...(options?.replyToMessageId
          ? { replyToMessageId: options.replyToMessageId }
          : {}),
        ...(options?.attachments?.length
          ? { attachments: options.attachments }
          : {}),
      }),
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

export async function updateGroupConversation(
  conversationId: string,
  payload: { title?: string },
) {
  return apiFetch<ApiConversationDetail>(
    `/conversations/${conversationId}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update group.",
  );
}

export async function addGroupMembers(
  conversationId: string,
  userIds: string[],
) {
  return apiFetch<ApiConversationDetail>(
    `/conversations/${conversationId}/members`,
    { method: "POST", body: JSON.stringify({ userIds }) },
    "Unable to add members.",
  );
}

/** Pass the current user's id to leave the group. */
export async function removeGroupMember(conversationId: string, userId: string) {
  return apiFetch<ApiConversationDetail | { conversationId: string; left: true }>(
    `/conversations/${conversationId}/members/${userId}`,
    { method: "DELETE" },
    "Unable to update group members.",
  );
}

export async function editConversationMessage(
  conversationId: string,
  messageId: string,
  body: string,
) {
  return apiFetch<ApiChatMessage>(
    `/conversations/${conversationId}/messages/${messageId}`,
    {
      method: "PATCH",
      body: JSON.stringify({ body }),
    },
    "Unable to edit message.",
  );
}

export async function deleteConversationMessage(
  conversationId: string,
  messageId: string,
) {
  return apiFetch<ApiChatMessage>(
    `/conversations/${conversationId}/messages/${messageId}`,
    { method: "DELETE" },
    "Unable to delete message.",
  );
}

export async function pinConversationMessage(
  conversationId: string,
  messageId: string,
  pinned: boolean,
) {
  return apiFetch<ApiChatMessage>(
    `/conversations/${conversationId}/messages/${messageId}/pin`,
    {
      method: "POST",
      body: JSON.stringify({ pinned }),
    },
    "Unable to update pin.",
  );
}

export async function toggleConversationReaction(
  conversationId: string,
  messageId: string,
  emoji: string,
) {
  return apiFetch<ApiChatMessage>(
    `/conversations/${conversationId}/messages/${messageId}/reactions`,
    {
      method: "POST",
      body: JSON.stringify({ emoji }),
    },
    "Unable to update reaction.",
  );
}

export async function listAnnouncementInbox() {
  return apiFetch<ListAnnouncementInboxResponse>(
    "/announcements/inbox",
    { method: "GET" },
    "Unable to load announcements.",
  );
}
