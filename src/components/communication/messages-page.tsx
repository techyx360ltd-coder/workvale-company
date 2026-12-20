"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createRealtimeSocket } from "@/lib/realtime";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { Modal } from "@/components/ui/modal";
import {
  type ApiChatMessage,
  type ApiClient,
  type ApiConversationDetail,
  type ApiConversationInboxItem,
  type ApiEmployeeListItem,
  createDirectConversation,
  getAuthMe,
  getConversation,
  listClients,
  listConversations,
  listEmployees,
  listOrgUsers,
  markConversationRead,
  sendConversationMessage,
  sendConversationTyping,
} from "@/lib/api";
import {
  mapApiUserToStaff,
  messageInboxFilters,
  type CompanyStaffMember,
  type MessageInboxFilter,
} from "@/lib/message-roster";
import { notifyMessagesUnreadCount } from "@/lib/messages-unread-events";
import { toast } from "@/lib/toast";

type MentionKind = "user" | "employee" | "client";

type MentionCandidate = {
  id: string;
  kind: MentionKind;
  name: string;
  subtitle: string;
  href?: string;
};

const MENTION_BADGE_STYLES: Record<MentionKind, string> = {
  user: "bg-navy/10 text-navy",
  employee: "bg-primary-soft text-primary",
  client: "bg-sky-100 text-sky-700",
};

const MENTION_KIND_LABELS: Record<MentionKind, string> = {
  user: "User",
  employee: "Employee",
  client: "Client",
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderMessageBody(
  body: string,
  candidates: MentionCandidate[],
  mine: boolean,
) {
  if (!body.includes("@") || candidates.length === 0) return body;

  const byLowerName = new Map<string, MentionCandidate>();
  for (const candidate of candidates) {
    const key = candidate.name.toLowerCase();
    if (!byLowerName.has(key)) byLowerName.set(key, candidate);
  }
  const names = [...byLowerName.values()]
    .map((c) => c.name)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  if (names.length === 0) return body;

  const regex = new RegExp(`@(${names.map(escapeRegExp).join("|")})(?=$|[\\s.,!?;:)])`, "gi");
  const parts: Array<string | { match: string; candidate: MentionCandidate; key: number }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(body)) !== null) {
    if (match.index > lastIndex) {
      parts.push(body.slice(lastIndex, match.index));
    }
    const found = byLowerName.get(match[1].toLowerCase());
    if (found) {
      parts.push({ match: match[0], candidate: found, key: idx++ });
    } else {
      parts.push(match[0]);
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < body.length) {
    parts.push(body.slice(lastIndex));
  }

  return parts.map((part) => {
    if (typeof part === "string") return part;
    const chipClass = mine
      ? "inline-flex items-center rounded bg-white/20 px-1 py-0.5 font-semibold text-white underline decoration-white/50 underline-offset-2 hover:bg-white/30"
      : "inline-flex items-center rounded bg-primary-soft px-1 py-0.5 font-semibold text-primary hover:bg-primary/15";
    if (part.candidate.href) {
      return (
        <Link
          key={part.key}
          href={part.candidate.href}
          className={chipClass}
          title={`${MENTION_KIND_LABELS[part.candidate.kind]}: ${part.candidate.name}`}
        >
          {part.match}
        </Link>
      );
    }
    return (
      <span
        key={part.key}
        className={chipClass}
        title={`${MENTION_KIND_LABELS[part.candidate.kind]}: ${part.candidate.name}`}
      >
        {part.match}
      </span>
    );
  });
}

function DoubleTickIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M18 6 7 17l-5-5" />
      <path d="m22 10-7.5 7.5L13 16" />
    </svg>
  );
}

function Avatar({
  initials,
  accent,
  online,
  avatarUrl,
  size = "md",
}: {
  initials: string;
  accent: string;
  online?: boolean;
  avatarUrl?: string | null;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "h-9 w-9 text-[11px]" : "h-11 w-11 text-xs";
  return (
    <span className="relative shrink-0">
      <span
        className={`flex items-center justify-center overflow-hidden rounded-full font-bold text-white ${dim}`}
        style={{ backgroundColor: accent }}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- external Cloudinary URL
          <img
            src={avatarUrl}
            alt={initials}
            className="h-full w-full object-cover"
          />
        ) : (
          initials
        )}
      </span>
      {online ? (
        <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-primary" />
      ) : null}
    </span>
  );
}

function conversationMeta(
  conversation: ApiConversationInboxItem,
  currentUserId: string,
  staffById: Map<string, CompanyStaffMember>,
) {
  if (conversation.kind === "group") {
    return {
      initials: conversation.title
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      accent: "#051C3D",
      subtitle: `${conversation.participantUserIds.length} members`,
      roleBadge: "Group chat",
      presence: "offline" as const,
      online: false,
      avatarUrl: null as string | null,
    };
  }
  const otherId = conversation.participantUserIds.find(
    (id) => id !== currentUserId,
  );
  const other = otherId ? staffById.get(otherId) : null;
  const presence = other?.presence ?? "offline";
  return {
    initials: other?.initials ?? "??",
    accent: other?.accent ?? "#59697F",
    subtitle: other?.roleName ?? "Team member",
    roleBadge: other?.roleName ?? "Team member",
    presence,
    online: presence === "online",
    status: other?.status,
    avatarUrl: other?.avatarUrl ?? null,
  };
}

export function MessagesPage() {
  const searchParams = useSearchParams();
  const conversationParam = searchParams.get("conversation");
  const { openSidebar } = useDashboardShell();
  const [currentUserId, setCurrentUserId] = useState("");
  const [staffById, setStaffById] = useState<Map<string, CompanyStaffMember>>(
    () => new Map(),
  );
  const [employeesList, setEmployeesList] = useState<ApiEmployeeListItem[]>([]);
  const [clientsList, setClientsList] = useState<ApiClient[]>([]);
  const [mentionTrigger, setMentionTrigger] = useState<{
    start: number;
    query: string;
  } | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [conversations, setConversations] = useState<ApiConversationInboxItem[]>(
    [],
  );
  const [selectedDetail, setSelectedDetail] =
    useState<ApiConversationDetail | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [filter, setFilter] = useState<MessageInboxFilter>("all");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeQuery, setComposeQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const selected = selectedDetail;

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, item) => sum + item.unreadCount, 0),
    [conversations],
  );

  useEffect(() => {
    notifyMessagesUnreadCount(unreadTotal);
  }, [unreadTotal]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((item) => {
      if (filter === "unread" && item.unreadCount === 0) return false;
      if (filter === "direct" && item.kind !== "direct") return false;
      if (filter === "group" && item.kind !== "group") return false;
      if (!q) return true;
      const meta = conversationMeta(item, currentUserId, staffById);
      return (
        item.title.toLowerCase().includes(q) ||
        item.lastMessage.toLowerCase().includes(q) ||
        meta.subtitle.toLowerCase().includes(q)
      );
    });
  }, [conversations, filter, search, currentUserId, staffById]);

  const messageableMembers = useMemo(() => {
    return [...staffById.values()].filter(
      (member) =>
        member.id !== currentUserId &&
        (member.status === "Active" || member.status === "Invited"),
    );
  }, [staffById, currentUserId]);

  const composeCandidates = useMemo(() => {
    const q = composeQuery.trim().toLowerCase();
    return messageableMembers.filter((member) => {
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.roleName.toLowerCase().includes(q)
      );
    });
  }, [composeQuery, messageableMembers]);

  const refreshInbox = useCallback(async () => {
    const inbox = await listConversations();
    setConversations(inbox.items);
    return inbox.items;
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [me, users, inbox, employees, clients] = await Promise.all([
          getAuthMe(),
          listOrgUsers(),
          listConversations(),
          listEmployees().catch(() => [] as ApiEmployeeListItem[]),
          listClients().catch(() => [] as ApiClient[]),
        ]);
        if (cancelled) return;
        setCurrentUserId(me.id);
        const map = new Map<string, CompanyStaffMember>();
        for (const user of users) {
          if (!user.isPlatformUser) {
            map.set(user.id, mapApiUserToStaff(user));
          }
        }
        setStaffById(map);
        setEmployeesList(employees);
        setClientsList(clients);
        setConversations(inbox.items);
        if (inbox.items[0]) {
          void openConversation(inbox.items[0].id, me.id);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load messages",
            error instanceof Error ? error.message : "Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
  }, []);

  const [typingByConversation, setTypingByConversation] = useState<
    Record<string, Record<string, string>>
  >({});
  const typingTimeoutsRef = useRef<Record<string, number>>({});
  const idleTypingTimerRef = useRef<number | null>(null);
  const lastTypingSentRef = useRef<number>(0);

  useEffect(() => {
    if (!currentUserId) return;

    const socket = createRealtimeSocket();

    socket.on(
      "chat.message.created",
      (payload: { conversationId: string; message: ApiChatMessage }) => {
        if (payload.message.senderId !== currentUserId) {
          setTypingByConversation((prev) => {
            const conv = prev[payload.conversationId];
            if (!conv || !(payload.message.senderId in conv)) return prev;
            const nextConv = { ...conv };
            delete nextConv[payload.message.senderId];
            return { ...prev, [payload.conversationId]: nextConv };
          });
          if (payload.conversationId === selectedId) {
            void markConversationRead(payload.conversationId).catch(() => {});
          }
        }

        setConversations((prev) =>
          prev.map((item) =>
            item.id === payload.conversationId
              ? {
                  ...item,
                  lastMessage: payload.message.body,
                  lastMessageAt: payload.message.sentAtLabel,
                  unreadCount:
                    payload.message.senderId === currentUserId ||
                    item.id === selectedId
                      ? item.unreadCount
                      : item.unreadCount + 1,
                }
              : item,
          ),
        );

        setSelectedDetail((prev) => {
          if (!prev || prev.id !== payload.conversationId) return prev;
          if (prev.messages.some((row) => row.id === payload.message.id)) {
            return prev;
          }
          return {
            ...prev,
            lastMessage: payload.message.body,
            lastMessageAt: payload.message.sentAtLabel,
            messages: [...prev.messages, payload.message],
          };
        });
      },
    );

    socket.on(
      "chat.conversation.read",
      (payload: { conversationId: string; userId: string; readAt: string }) => {
        setSelectedDetail((prev) => {
          if (!prev || prev.id !== payload.conversationId) return prev;
          return {
            ...prev,
            participantReadAt: {
              ...(prev.participantReadAt ?? {}),
              [payload.userId]: payload.readAt,
            },
          };
        });
      },
    );

    socket.on(
      "chat.typing",
      (payload: {
        conversationId: string;
        userId: string;
        userName: string;
        isTyping: boolean;
      }) => {
        if (payload.userId === currentUserId) return;
        const key = `${payload.conversationId}:${payload.userId}`;
        if (typingTimeoutsRef.current[key]) {
          window.clearTimeout(typingTimeoutsRef.current[key]);
          delete typingTimeoutsRef.current[key];
        }

        setTypingByConversation((prev) => {
          const conv = { ...(prev[payload.conversationId] ?? {}) };
          if (payload.isTyping) {
            conv[payload.userId] = payload.userName;
          } else {
            delete conv[payload.userId];
          }
          return { ...prev, [payload.conversationId]: conv };
        });

        if (payload.isTyping) {
          typingTimeoutsRef.current[key] = window.setTimeout(() => {
            setTypingByConversation((prev) => {
              const conv = prev[payload.conversationId];
              if (!conv || !(payload.userId in conv)) return prev;
              const nextConv = { ...conv };
              delete nextConv[payload.userId];
              return { ...prev, [payload.conversationId]: nextConv };
            });
            delete typingTimeoutsRef.current[key];
          }, 4000);
        }
      },
    );

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [currentUserId, selectedId]);

  useEffect(() => {
    if (!conversationParam || !currentUserId || loading) return;
    const exists = conversations.some((item) => item.id === conversationParam);
    if (!exists) return;
    if (selectedId === conversationParam) return;
    void openConversation(conversationParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open when URL param or inbox loads
  }, [conversationParam, conversations, currentUserId, loading, selectedId]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedId, selected?.messages.length]);

  async function openConversation(id: string, actorId = currentUserId) {
    setSelectedId(id);
    setConversations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, unreadCount: 0 } : item,
      ),
    );
    try {
      const detail = await getConversation(id);
      setSelectedDetail(detail);
      await markConversationRead(id);
    } catch (error) {
      toast.error(
        "Unable to open conversation",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
    if (!actorId) return;
  }

  const mentionCandidates = useMemo<MentionCandidate[]>(() => {
    const items: MentionCandidate[] = [];
    for (const member of staffById.values()) {
      items.push({
        id: `user:${member.id}`,
        kind: "user",
        name: member.name,
        subtitle: member.roleName,
      });
    }
    for (const emp of employeesList) {
      const fullName = `${emp.firstName} ${emp.lastName}`.trim();
      if (!fullName) continue;
      items.push({
        id: `employee:${emp.id}`,
        kind: "employee",
        name: fullName,
        subtitle: emp.employeeNumber || emp.email || "Employee",
        href: `/employees/${emp.id}`,
      });
    }
    for (const client of clientsList) {
      if (!client.name) continue;
      items.push({
        id: `client:${client.id}`,
        kind: "client",
        name: client.name,
        subtitle: client.industry || "Client company",
        href: `/clients/${client.id}`,
      });
    }
    return items;
  }, [staffById, employeesList, clientsList]);

  const mentionSuggestions = useMemo(() => {
    if (!mentionTrigger) return [];
    const q = mentionTrigger.query.trim().toLowerCase();
    return mentionCandidates
      .filter((item) => {
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          MENTION_KIND_LABELS[item.kind].toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [mentionTrigger, mentionCandidates]);

  function updateMentionTrigger(value: string, caret: number | null) {
    if (caret === null) {
      setMentionTrigger(null);
      return;
    }
    const beforeCaret = value.slice(0, caret);
    const match = beforeCaret.match(/(^|\s)@([^\s@]*)$/);
    if (!match) {
      setMentionTrigger(null);
      return;
    }
    const query = match[2] ?? "";
    const start = caret - query.length - 1;
    setMentionTrigger({ start, query });
    setMentionIndex(0);
  }

  function insertMention(candidate: MentionCandidate) {
    if (!mentionTrigger) return;
    const caret = textareaRef.current?.selectionStart ?? draft.length;
    const before = draft.slice(0, mentionTrigger.start);
    const after = draft.slice(caret);
    const inserted = `@${candidate.name} `;
    const nextValue = `${before}${inserted}${after}`;
    handleDraftChange(nextValue, before.length + inserted.length);
    setMentionTrigger(null);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const pos = before.length + inserted.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function handleDraftChange(next: string, caret?: number | null) {
    setDraft(next);
    updateMentionTrigger(
      next,
      caret !== undefined ? caret : (textareaRef.current?.selectionStart ?? next.length),
    );
    if (!selected) return;

    const conversationId = selected.id;
    const hasText = next.trim().length > 0;
    const now = Date.now();

    if (idleTypingTimerRef.current) {
      window.clearTimeout(idleTypingTimerRef.current);
      idleTypingTimerRef.current = null;
    }

    if (hasText) {
      if (now - lastTypingSentRef.current > 2000) {
        lastTypingSentRef.current = now;
        void sendConversationTyping(conversationId, true).catch(() => {});
      }
      idleTypingTimerRef.current = window.setTimeout(() => {
        lastTypingSentRef.current = 0;
        void sendConversationTyping(conversationId, false).catch(() => {});
      }, 2500);
    } else if (lastTypingSentRef.current > 0) {
      lastTypingSentRef.current = 0;
      void sendConversationTyping(conversationId, false).catch(() => {});
    }
  }

  async function sendMessage() {
    const body = draft.trim();
    if (!body || !selected || sending) return;
    if (idleTypingTimerRef.current) {
      window.clearTimeout(idleTypingTimerRef.current);
      idleTypingTimerRef.current = null;
    }
    if (lastTypingSentRef.current > 0) {
      lastTypingSentRef.current = 0;
      void sendConversationTyping(selected.id, false).catch(() => {});
    }

    setSending(true);
    try {
      const detail = await sendConversationMessage(selected.id, body);
      setSelectedDetail(detail);
      setConversations((prev) =>
        prev.map((item) =>
          item.id === detail.id
            ? {
                id: detail.id,
                kind: detail.kind,
                title: detail.title,
                participantUserIds: detail.participantUserIds,
                lastMessage: detail.lastMessage,
                lastMessageAt: detail.lastMessageAt,
                unreadCount: 0,
              }
            : item,
        ),
      );
      setDraft("");
    } catch (error) {
      toast.error(
        "Unable to send message",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSending(false);
    }
  }

  async function startDirectChat(memberId: string) {
    const member = staffById.get(memberId);
    if (!member) return;

    if (member.status === "Invited") {
      toast.info(
        "Invite pending",
        `${member.name} hasn’t accepted their invite yet. You can message them once they join.`,
      );
      return;
    }

    if (member.status === "Suspended") {
      toast.info(
        "Access suspended",
        `${member.name} cannot receive company messages right now.`,
      );
      return;
    }

    const existing = conversations.find(
      (item) =>
        item.kind === "direct" &&
        item.participantUserIds.includes(memberId) &&
        item.participantUserIds.includes(currentUserId),
    );

    if (existing) {
      await openConversation(existing.id);
      setComposeOpen(false);
      setComposeQuery("");
      return;
    }

    try {
      const detail = await createDirectConversation(memberId);
      const inboxItem: ApiConversationInboxItem = {
        id: detail.id,
        kind: detail.kind,
        title: detail.title,
        participantUserIds: detail.participantUserIds,
        lastMessage: detail.lastMessage,
        lastMessageAt: detail.lastMessageAt,
        unreadCount: detail.unreadCount,
      };
      setConversations((prev) => [inboxItem, ...prev]);
      setSelectedId(detail.id);
      setSelectedDetail(detail);
      setComposeOpen(false);
      setComposeQuery("");
      toast.success("Conversation started", `Messaging ${member.name}.`);
    } catch (error) {
      toast.error(
        "Unable to start conversation",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  const selectedMeta = selected
    ? conversationMeta(selected, currentUserId, staffById)
    : null;

  const filterCounts: Record<MessageInboxFilter, number> = {
    all: conversations.length,
    unread: unreadTotal,
    direct: conversations.filter((item) => item.kind === "direct").length,
    group: conversations.filter((item) => item.kind === "group").length,
  };

  return (
    <>
      <Topbar
        breadcrumb="Communication / Messages"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Messages
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Internal conversations with invited staff and members of your
              company workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            + New message
          </button>
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="grid min-h-[640px] lg:grid-cols-[340px_minmax(0,1fr)]">
            <aside className="border-b border-border lg:border-r lg:border-b-0">
              <div className="space-y-3 border-b border-border p-4">
                <label className="relative block">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search conversations"
                    className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  {messageInboxFilters.map((item) => {
                    const count = filterCounts[item.id];
                    const isActive = filter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setFilter(item.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          isActive
                            ? "bg-navy text-white"
                            : "bg-surface text-muted hover:text-navy"
                        }`}
                      >
                        <span>{item.label}</span>
                        <span
                          className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                            isActive
                              ? "bg-white/20 text-white"
                              : item.id === "unread" && count > 0
                                ? "bg-primary text-white"
                                : "bg-border/70 text-navy"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="max-h-[560px] overflow-y-auto">
                {loading ? (
                  <div className="px-5 py-12 text-center text-sm text-muted">
                    Loading conversations…
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="px-5 py-12 text-center">
                    <p className="text-sm font-semibold text-navy">
                      No conversations found
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Start a message with an active company member.
                    </p>
                  </div>
                ) : (
                  <ul>
                    {filtered.map((conversation) => {
                      const meta = conversationMeta(
                        conversation,
                        currentUserId,
                        staffById,
                      );
                      const active = conversation.id === selectedId;
                      return (
                        <li key={conversation.id}>
                          <button
                            type="button"
                            onClick={() => void openConversation(conversation.id)}
                            className={`flex w-full items-start gap-3 border-b border-border px-4 py-3.5 text-left transition ${
                              active
                                ? "bg-primary-soft/50"
                                : "hover:bg-surface/70"
                            }`}
                          >
                            <Avatar
                              initials={meta.initials}
                              accent={meta.accent}
                              online={meta.online}
                              avatarUrl={meta.avatarUrl}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-2">
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <span className="truncate text-sm font-semibold text-navy">
                                    {conversation.title}
                                  </span>
                                  {conversation.unreadCount > 0 ? (
                                    <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">
                                      {conversation.unreadCount}
                                    </span>
                                  ) : null}
                                </span>
                                <span className="shrink-0 text-[11px] text-muted">
                                  {conversation.lastMessageAt}
                                </span>
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-muted">
                                {meta.subtitle}
                                {conversation.kind === "group"
                                  ? " · Group"
                                  : ""}
                              </span>
                              <span className="mt-1 block truncate text-sm text-muted">
                                {conversation.lastMessage}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </aside>

            <div className="flex min-h-[560px] flex-col">
              {selected && selectedMeta ? (
                <>
                  <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        initials={selectedMeta.initials}
                        accent={selectedMeta.accent}
                        online={selectedMeta.online}
                        avatarUrl={selectedMeta.avatarUrl}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy">
                          {selected.title}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {selected &&
                          Object.values(typingByConversation[selected.id] ?? {})
                            .length > 0 ? (
                            <span className="font-medium text-primary">
                              {Object.values(
                                typingByConversation[selected.id] ?? {},
                              ).join(", ")}{" "}
                              typing…
                            </span>
                          ) : selected.kind === "group" ? (
                            selected.participantUserIds
                              .map((id) => staffById.get(id)?.name)
                              .filter(Boolean)
                              .join(", ")
                          ) : (
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  selectedMeta.presence === "online"
                                    ? "bg-primary"
                                    : selectedMeta.presence === "away"
                                      ? "bg-amber-400"
                                      : "bg-slate-300"
                                }`}
                              />
                              <span>
                                {selectedMeta.presence === "online"
                                  ? "Online"
                                  : selectedMeta.presence === "away"
                                    ? "Away"
                                    : "Offline"}
                              </span>
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                      {selectedMeta.roleBadge}
                    </span>
                  </div>

                  <div className="flex-1 space-y-4 overflow-y-auto bg-surface/30 px-5 py-5">
                    {selected.messages.length === 0 ? (
                      <div className="flex h-full items-center justify-center">
                        <p className="text-sm text-muted">
                          No messages yet. Say hello to start the conversation.
                        </p>
                      </div>
                    ) : (
                      selected.messages.map((message) => {
                        const mine = message.senderId === currentUserId;
                        const sender = staffById.get(message.senderId);
                        const sentMs = new Date(message.sentAt).getTime();
                        const isRead =
                          mine &&
                          Number.isFinite(sentMs) &&
                          Object.entries(selected.participantReadAt ?? {}).some(
                            ([uid, readAt]) =>
                              uid !== currentUserId &&
                              Boolean(readAt) &&
                              new Date(readAt as string).getTime() >= sentMs,
                          );
                        return (
                          <div
                            key={message.id}
                            className={`flex ${mine ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${
                                mine
                                  ? "bg-primary text-white"
                                  : "border border-border bg-white text-navy"
                              }`}
                            >
                              {!mine && selected.kind === "group" ? (
                                <p
                                  className={`mb-1 text-xs font-semibold ${
                                    mine ? "text-white/80" : "text-primary"
                                  }`}
                                >
                                  {message.senderName ?? sender?.name ?? "Staff"}
                                </p>
                              ) : null}
                              <p className="text-sm whitespace-pre-wrap">
                                {renderMessageBody(
                                  message.body,
                                  mentionCandidates,
                                  mine,
                                )}
                              </p>
                              <div
                                className={`mt-1.5 flex items-center gap-1.5 text-[11px] ${
                                  mine
                                    ? "justify-end text-white/80"
                                    : "text-muted"
                                }`}
                              >
                                <span>{message.sentAtLabel}</span>
                                {mine ? (
                                  <span
                                    title={isRead ? "Read" : "Delivered"}
                                    aria-label={isRead ? "Read" : "Delivered"}
                                    className={
                                      isRead
                                        ? "inline-flex items-center rounded-full bg-white/95 px-1 py-0.5 text-[#2563eb]"
                                        : "inline-flex items-center text-white/75"
                                    }
                                  >
                                    <DoubleTickIcon className="h-3.5 w-3.5" />
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    {selected &&
                    Object.values(typingByConversation[selected.id] ?? {})
                      .length > 0 ? (
                      <div className="flex justify-start">
                        <div className="inline-flex items-center gap-2 rounded-2xl border border-border bg-white px-3.5 py-2 text-xs text-muted">
                          <span>
                            {Object.values(
                              typingByConversation[selected.id] ?? {},
                            ).join(", ")}{" "}
                            is typing
                          </span>
                          <span className="inline-flex gap-0.5">
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
                          </span>
                        </div>
                      </div>
                    ) : null}
                    <div ref={threadEndRef} />
                  </div>

                  <div className="relative border-t border-border p-4">
                    {mentionTrigger && mentionSuggestions.length > 0 ? (
                      <div
                        role="listbox"
                        aria-label="Mention suggestions"
                        className="absolute right-4 bottom-full left-4 z-20 mb-2 max-h-60 overflow-y-auto rounded-xl border border-border bg-white p-1.5 shadow-[0_12px_32px_rgba(5,28,61,0.12)]"
                      >
                        {mentionSuggestions.map((candidate, index) => {
                          const highlighted = index === mentionIndex;
                          return (
                            <button
                              key={candidate.id}
                              type="button"
                              role="option"
                              aria-selected={highlighted}
                              onMouseDown={(event) => {
                                event.preventDefault();
                                insertMention(candidate);
                              }}
                              onMouseEnter={() => setMentionIndex(index)}
                              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                                highlighted
                                  ? "bg-primary-soft/70 text-navy"
                                  : "text-navy hover:bg-surface"
                              }`}
                            >
                              <span className="min-w-0">
                                <span className="block truncate font-semibold">
                                  @{candidate.name}
                                </span>
                                <span className="block truncate text-xs text-muted">
                                  {candidate.subtitle}
                                </span>
                              </span>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  MENTION_BADGE_STYLES[candidate.kind]
                                }`}
                              >
                                {MENTION_KIND_LABELS[candidate.kind]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                    <div className="flex items-end gap-2">
                      <textarea
                        ref={textareaRef}
                        value={draft}
                        onChange={(event) =>
                          handleDraftChange(
                            event.target.value,
                            event.target.selectionStart,
                          )
                        }
                        onClick={(event) =>
                          updateMentionTrigger(
                            event.currentTarget.value,
                            event.currentTarget.selectionStart,
                          )
                        }
                        onKeyDown={(event) => {
                          if (mentionTrigger && mentionSuggestions.length > 0) {
                            if (event.key === "ArrowDown") {
                              event.preventDefault();
                              setMentionIndex(
                                (prev) => (prev + 1) % mentionSuggestions.length,
                              );
                              return;
                            }
                            if (event.key === "ArrowUp") {
                              event.preventDefault();
                              setMentionIndex(
                                (prev) =>
                                  (prev - 1 + mentionSuggestions.length) %
                                  mentionSuggestions.length,
                              );
                              return;
                            }
                            if (event.key === "Enter" || event.key === "Tab") {
                              event.preventDefault();
                              const chosen = mentionSuggestions[mentionIndex];
                              if (chosen) insertMention(chosen);
                              return;
                            }
                            if (event.key === "Escape") {
                              event.preventDefault();
                              setMentionTrigger(null);
                              return;
                            }
                          }
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            void sendMessage();
                          }
                        }}
                        rows={2}
                        placeholder="Write a message… type @ to mention a user, employee, or client"
                        className="min-h-[72px] flex-1 resize-none rounded-xl border border-border bg-white px-3 py-2.5 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                      <button
                        type="button"
                        onClick={() => void sendMessage()}
                        disabled={!draft.trim() || sending}
                        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                      >
                        Send
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-muted">
                      Messages stay inside your company. Only invited members
                      with access can participate.
                    </p>
                  </div>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center px-6 text-center">
                  <div>
                    <h3 className="text-lg font-semibold text-navy">
                      Select a conversation
                    </h3>
                    <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                      Choose a thread or start a new message with an invited
                      company member.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {composeOpen ? (
        <Modal
          title="New message"
          description="Choose an invited staff member from your company."
          size="sm"
          onClose={() => {
            setComposeOpen(false);
            setComposeQuery("");
          }}
        >
          <label className="relative block">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={composeQuery}
              onChange={(event) => setComposeQuery(event.target.value)}
              placeholder="Search by name, email or role"
              className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>

          <ul className="mt-4 max-h-72 space-y-1 overflow-y-auto">
            {composeCandidates.length === 0 ? (
              <li className="px-2 py-8 text-center text-sm text-muted">
                No matching company members.
              </li>
            ) : (
              composeCandidates.map((member) => (
                <li key={member.id}>
                  <button
                    type="button"
                    onClick={() => void startDirectChat(member.id)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-surface"
                  >
                    <Avatar
                      initials={member.initials}
                      accent={member.accent}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-navy">
                        {member.name}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {member.roleName} · {member.email}
                      </span>
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        member.status === "Active"
                          ? "bg-primary-soft text-primary"
                          : "bg-[#fff4e5] text-warning"
                      }`}
                    >
                      {member.status}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </Modal>
      ) : null}
    </>
  );
}
