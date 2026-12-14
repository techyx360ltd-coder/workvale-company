export const MESSAGES_UNREAD_SYNC_EVENT = "workvale:messages-unread-sync";

export function notifyMessagesUnreadCount(count: number) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<number>(MESSAGES_UNREAD_SYNC_EVENT, { detail: count }),
  );
}