"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { MessageIcon } from "@/components/dashboard/nav-icons";
import {
  getAuthMe,
  getCompanyToken,
  listConversations,
  REALTIME_BASE,
  type ApiChatMessage,
} from "@/lib/api";
import {
  MESSAGES_UNREAD_SYNC_EVENT,
  notifyMessagesUnreadCount,
} from "@/lib/messages-unread-events";

function formatBadge(count: number) {
  if (count <= 0) return null;
  return count > 99 ? "99+" : String(count);
}

export function MessagesChatLink() {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);
  const currentUserIdRef = useRef("");
  const socketRef = useRef<Socket | null>(null);

  const refreshUnread = useCallback(async () => {
    try {
      const inbox = await listConversations();
      const total = inbox.items.reduce(
        (sum, item) => sum + item.unreadCount,
        0,
      );
      setUnreadCount(total);
      notifyMessagesUnreadCount(total);
    } catch {
      // Keep the last known badge if the request fails briefly.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const me = await getAuthMe();
        if (!cancelled) currentUserIdRef.current = me.id;
      } catch {
        // Unread total still loads from inbox.
      }
      if (!cancelled) await refreshUnread();
    }
    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [refreshUnread]);

  useEffect(() => {
    function onSync(event: Event) {
      const custom = event as CustomEvent<number>;
      if (typeof custom.detail === "number") {
        setUnreadCount(custom.detail);
      }
    }
    window.addEventListener(MESSAGES_UNREAD_SYNC_EVENT, onSync);
    return () => window.removeEventListener(MESSAGES_UNREAD_SYNC_EVENT, onSync);
  }, []);

  useEffect(() => {
    const token = getCompanyToken();
    if (!token) return;

    const socket = io(`${REALTIME_BASE}/realtime`, {
      auth: { token },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on(
      "chat.message.created",
      (payload: { conversationId: string; message: ApiChatMessage }) => {
        const actorId = currentUserIdRef.current;
        if (payload.message.senderId === actorId) return;
        if (pathname === "/messages") return;
        void refreshUnread();
      },
    );

    socket.on("connect", () => {
      void refreshUnread();
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [pathname, refreshUnread]);

  useEffect(() => {
    if (pathname === "/messages") return;
    void refreshUnread();
  }, [pathname, refreshUnread]);

  const badgeLabel = formatBadge(unreadCount);

  return (
    <Link
      href="/messages"
      className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-white text-navy transition hover:bg-surface"
      aria-label={
        unreadCount > 0 ? `Messages, ${unreadCount} unread` : "Messages"
      }
    >
      <MessageIcon className="h-4 w-4" />
      {badgeLabel ? (
        <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
          {badgeLabel}
        </span>
      ) : null}
    </Link>
  );
}