"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { BellIcon } from "@/components/dashboard/nav-icons";
import {
  type ApiInAppNotification,
  getCompanyToken,
  getNotificationsUnreadCount,
  listInAppNotifications,
  markAllInAppNotificationsRead,
  markInAppNotificationRead,
  REALTIME_BASE,
} from "@/lib/api";

function formatRelativeTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

function notificationHref(item: ApiInAppNotification) {
  if (item.type === "message.received") {
    return "/messages";
  }
  if (item.type === "announcement.published") {
    return "/notifications";
  }
  if (item.type.startsWith("support_ticket.")) {
    return "/help-support";
  }
  if (
    item.type === "contract.expiring" ||
    item.type === "contract.renewal_due"
  ) {
    return "/contract-renewals";
  }
  if (typeof item.data?.href === "string" && item.data.href.startsWith("/")) {
    return item.data.href;
  }
  return "/notifications";
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<ApiInAppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

  const refreshCount = useCallback(async () => {
    try {
      const result = await getNotificationsUnreadCount();
      setUnreadCount(result.count);
    } catch {
      // Keep last known count if the request fails briefly.
    }
  }, []);

  const refreshList = useCallback(async () => {
    setLoading(true);
    try {
      const result = await listInAppNotifications();
      setItems(result.items.slice(0, 12));
    } catch {
      // Badge still works from count + socket.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCount();
  }, [refreshCount]);

  useEffect(() => {
    const token = getCompanyToken();
    if (!token) return;

    const socket = io(`${REALTIME_BASE}/realtime`, {
      auth: { token },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("notification.created", (payload: ApiInAppNotification) => {
      setUnreadCount((count) => count + 1);
      setItems((current) => {
        if (current.some((item) => item.id === payload.id)) return current;
        return [payload, ...current].slice(0, 12);
      });
    });

    socket.on("connect", () => {
      void refreshCount();
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [refreshCount]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) void refreshList();
  }, [open, refreshList]);

  async function handleMarkAllRead() {
    try {
      await markAllInAppNotificationsRead();
      setUnreadCount(0);
      setItems((current) =>
        current.map((item) =>
          item.readAt ? item : { ...item, readAt: new Date().toISOString() },
        ),
      );
    } catch {
      // no-op
    }
  }

  async function handleItemClick(item: ApiInAppNotification) {
    if (!item.readAt) {
      try {
        await markInAppNotificationRead(item.id);
        setItems((current) =>
          current.map((row) =>
            row.id === item.id
              ? { ...row, readAt: new Date().toISOString() }
              : row,
          ),
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch {
        // still navigate if mark-read fails
      }
    }
    setOpen(false);
  }

  const badgeLabel =
    unreadCount > 99 ? "99+" : unreadCount > 0 ? String(unreadCount) : null;

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-white text-navy transition hover:bg-surface"
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <BellIcon className="h-4 w-4" />
        {badgeLabel ? (
          <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {badgeLabel}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute top-[calc(100%+8px)] right-0 z-50 w-[min(100vw-2rem,22rem)] overflow-hidden rounded-xl border border-border bg-white shadow-[0_16px_40px_rgba(5,28,61,0.14)]"
        >
          <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
            <p className="text-sm font-semibold text-navy">Notifications</p>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="text-xs font-medium text-primary transition hover:text-navy"
              >
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-muted">
                Loading…
              </p>
            ) : items.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-muted">
                You&apos;re all caught up.
              </p>
            ) : (
              items.map((item) => {
                const href = notificationHref(item);
                return (
                  <Link
                    key={item.id}
                    href={href}
                    role="menuitem"
                    className={`block w-full border-b border-border px-3 py-2.5 text-left transition last:border-b-0 hover:bg-surface ${
                      item.readAt ? "bg-white" : "bg-primary/[0.03]"
                    }`}
                    onClick={() => void handleItemClick(item)}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span
                        className={`text-sm ${
                          item.readAt
                            ? "font-medium text-navy"
                            : "font-semibold text-navy"
                        }`}
                      >
                        {item.title}
                      </span>
                      {!item.readAt ? (
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      ) : null}
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-xs text-muted">
                      {item.body}
                    </span>
                    <span className="mt-1 block text-[11px] text-muted">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
