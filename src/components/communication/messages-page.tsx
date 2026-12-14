"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { io } from "socket.io-client";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import {
  type ApiChatMessage,
  type ApiConversationDetail,
  type ApiConversationInboxItem,
  createDirectConversation,
  getAuthMe,
  getCompanyToken,
  getConversation,
  listConversations,
  listOrgUsers,
  markConversationRead,
  REALTIME_BASE,
  sendConversationMessage,
} from "@/lib/api";
import {
  mapApiUserToStaff,
  messageInboxFilters,
  type CompanyStaffMember,
  type MessageInboxFilter,
} from "@/lib/message-roster";
import { notifyMessagesUnreadCount } from "@/lib/messages-unread-events";
import { toast } from "@/lib/toast";

function Avatar({
  initials,
  accent,
  online,
  size = "md",
}: {
  initials: string;
  accent: string;
  online?: boolean;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "h-9 w-9 text-[11px]" : "h-11 w-11 text-xs";
  return (
    <span className="relative shrink-0">
      <span
        className={`flex items-center justify-center rounded-xl font-bold text-white ${dim}`}
        style={{ backgroundColor: accent }}
      >
        {initials}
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
      online: false,
    };
  }
  const otherId = conversation.participantUserIds.find(
    (id) => id !== currentUserId,
  );
  const other = otherId ? staffById.get(otherId) : null;
  return {
    initials: other?.initials ?? "??",
    accent: other?.accent ?? "#59697F",
    subtitle: other?.roleName ?? "Team member",
    online: false,
    status: other?.status,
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
        const [me, users, inbox] = await Promise.all([
          getAuthMe(),
          listOrgUsers(),
          listConversations(),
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

  useEffect(() => {
    const token = getCompanyToken();
    if (!token || !currentUserId) return;

    const socket = io(`${REALTIME_BASE}/realtime`, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on(
      "chat.message.created",
      (payload: { conversationId: string; message: ApiChatMessage }) => {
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

  async function sendMessage() {
    const body = draft.trim();
    if (!body || !selected || sending) return;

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

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Conversations"
            value={conversations.length}
            hint="Direct and group threads"
          />
          <StatCard
            label="Unread"
            value={unreadTotal}
            hint="Awaiting your reply"
            hintTone={unreadTotal > 0 ? "warning" : "success"}
          />
          <StatCard
            label="Messageable staff"
            value={
              messageableMembers.filter((member) => member.status === "Active")
                .length
            }
            hint="Active invited members"
            hintTone="success"
          />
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
                  {messageInboxFilters.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilter(item.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        filter === item.id
                          ? "bg-navy text-white"
                          : "bg-surface text-muted hover:text-navy"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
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
                            />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-2">
                                <span className="truncate text-sm font-semibold text-navy">
                                  {conversation.title}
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
                              <span className="mt-1 flex items-center justify-between gap-2">
                                <span className="truncate text-sm text-muted">
                                  {conversation.lastMessage}
                                </span>
                                {conversation.unreadCount > 0 ? (
                                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">
                                    {conversation.unreadCount}
                                  </span>
                                ) : null}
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
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy">
                          {selected.title}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {selected.kind === "group"
                            ? selected.participantUserIds
                                .map((id) => staffById.get(id)?.name)
                                .filter(Boolean)
                                .join(", ")
                            : selectedMeta.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                      Company staff only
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
                                {message.body}
                              </p>
                              <p
                                className={`mt-1.5 text-[11px] ${
                                  mine ? "text-white/75" : "text-muted"
                                }`}
                              >
                                {message.sentAtLabel}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={threadEndRef} />
                  </div>

                  <div className="border-t border-border p-4">
                    <div className="flex items-end gap-2">
                      <textarea
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            void sendMessage();
                          }
                        }}
                        rows={2}
                        placeholder="Write a message to company staff…"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-navy/40 animate-fade-in"
            aria-label="Close compose"
            onClick={() => {
              setComposeOpen(false);
              setComposeQuery("");
            }}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-navy">New message</h3>
                <p className="mt-1 text-sm text-muted">
                  Choose an invited staff member from your company.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setComposeOpen(false);
                  setComposeQuery("");
                }}
                className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy"
                aria-label="Close"
              >
                <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                  <path
                    d="M4 4l8 8M12 4l-8 8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <label className="relative mt-4 block">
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
                        online={member.online}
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
          </div>
        </div>
      ) : null}
    </>
  );
}

function StatCard({
  label,
  value,
  hint,
  hintTone = "muted",
}: {
  label: string;
  value: number;
  hint: string;
  hintTone?: "muted" | "success" | "warning" | "danger";
}) {
  const hintClass = {
    muted: "text-muted",
    success: "text-primary",
    warning: "text-warning",
    danger: "text-danger",
  }[hintTone];

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {value.toLocaleString()}
      </p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}
