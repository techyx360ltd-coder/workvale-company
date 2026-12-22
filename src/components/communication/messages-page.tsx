"use client";

import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createRealtimeSocket } from "@/lib/realtime";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { Modal } from "@/components/ui/modal";
import {
  type ApiChatAttachment,
  type ApiChatMessage,
  type ApiClient,
  type ApiConversationDetail,
  type ApiConversationInboxItem,
  type ApiEmployeeListItem,
  addGroupMembers,
  createDirectConversation,
  createGroupConversation,
  deleteConversationMessage,
  removeGroupMember,
  updateGroupConversation,
  editConversationMessage,
  getAuthMe,
  getConversation,
  listClients,
  listConversations,
  listEmployees,
  listOrgUsers,
  markConversationRead,
  pinConversationMessage,
  sendConversationMessage,
  sendConversationTyping,
  toggleConversationReaction,
} from "@/lib/api";
import { uploadChatAttachment } from "@/lib/cloudinary-upload";
import {
  mapApiUserToStaff,
  messageInboxFilters,
  type CompanyStaffMember,
  type MessageInboxFilter,
} from "@/lib/message-roster";
import { notifyMessagesUnreadCount } from "@/lib/messages-unread-events";
import {
  isMessageSoundEnabled,
  playMessageTone,
  setMessageSoundEnabled,
} from "@/lib/message-sound";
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

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "🙏", "🎉"] as const;

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ActionIcon({
  children,
  className = "h-4 w-4",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {children}
    </svg>
  );
}

const ReplyIcon = ({ className }: { className?: string }) => (
  <ActionIcon className={className}>
    <path d="M9 17 4 12l5-5" />
    <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
  </ActionIcon>
);

const SmileIcon = ({ className }: { className?: string }) => (
  <ActionIcon className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
    <path d="M9 9h.01M15 9h.01" />
  </ActionIcon>
);

const PinIcon = ({ className }: { className?: string }) => (
  <ActionIcon className={className}>
    <path d="M12 17v5" />
    <path d="M9 10.76V6h6v4.76a2 2 0 0 0 1.11 1.79l1.78.9A2 2 0 0 1 19 15.24V17H5v-1.76a2 2 0 0 1 1.11-1.79l1.78-.9A2 2 0 0 0 9 10.76z" />
    <path d="M8 6h8" />
  </ActionIcon>
);

const PencilIcon = ({ className }: { className?: string }) => (
  <ActionIcon className={className}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
  </ActionIcon>
);

const TrashIcon = ({ className }: { className?: string }) => (
  <ActionIcon className={className}>
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M19 6l-1 14H6L5 6" />
    <path d="M10 11v6M14 11v6" />
  </ActionIcon>
);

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
  const [composeMode, setComposeMode] = useState<"direct" | "group">("direct");
  const [composeQuery, setComposeQuery] = useState("");
  const [groupTitle, setGroupTitle] = useState("");
  const [groupMemberIds, setGroupMemberIds] = useState<string[]>([]);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [replyingTo, setReplyingTo] = useState<ApiChatMessage | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<
    ApiChatAttachment[]
  >([]);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [reactionPickerMessageId, setReactionPickerMessageId] = useState<
    string | null
  >(null);
  const [threadSearchOpen, setThreadSearchOpen] = useState(false);
  const [threadSearchQuery, setThreadSearchQuery] = useState("");
  const [threadSearchIndex, setThreadSearchIndex] = useState(0);
  const [unreadCutoffMs, setUnreadCutoffMs] = useState<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [actionMenu, setActionMenu] = useState<{
    id: string;
    top: number;
    left: number;
  } | null>(null);
  const [swipeOffset, setSwipeOffset] = useState<{
    id: string;
    dx: number;
  } | null>(null);
  const gestureRef = useRef<{
    id: string;
    x: number;
    y: number;
    pointerType: string;
    swiping: boolean;
  } | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const selectedIdRef = useRef<string>("");
  const [manageOpen, setManageOpen] = useState(false);
  const [manageTitle, setManageTitle] = useState("");
  const [manageAddIds, setManageAddIds] = useState<string[]>([]);
  const [manageAddQuery, setManageAddQuery] = useState("");
  const [savingManage, setSavingManage] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    | { kind: "delete-message"; messageId: string }
    | { kind: "remove-member"; userId: string; name: string }
    | { kind: "leave-group"; title: string }
    | null
  >(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    setSoundOn(isMessageSoundEnabled());
  }, []);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const selected = selectedDetail;

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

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

  const manageAddCandidates = useMemo(() => {
    if (!selectedDetail) return [];
    const inGroup = new Set(selectedDetail.participantUserIds);
    const q = manageAddQuery.trim().toLowerCase();
    return messageableMembers.filter((member) => {
      if (inGroup.has(member.id) || member.status !== "Active") return false;
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.roleName.toLowerCase().includes(q)
      );
    });
  }, [selectedDetail, manageAddQuery, messageableMembers]);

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
          playMessageTone("received");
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
      "chat.conversation.removed",
      (payload: { conversationId: string }) => {
        setConversations((prev) =>
          prev.filter((item) => item.id !== payload.conversationId),
        );
        if (selectedIdRef.current === payload.conversationId) {
          selectedIdRef.current = "";
          setSelectedId("");
          setSelectedDetail(null);
          setManageOpen(false);
        }
      },
    );

    socket.on(
      "chat.conversation.updated",
      (payload: { conversationId: string }) => {
        void refreshInbox().catch(() => {});
        if (selectedIdRef.current === payload.conversationId) {
          void getConversation(payload.conversationId)
            .then((detail) => setSelectedDetail(detail))
            .catch(() => {});
        }
      },
    );

    socket.on(
      "chat.message.updated",
      (payload: { conversationId: string; message: ApiChatMessage }) => {
        setSelectedDetail((prev) => {
          if (!prev || prev.id !== payload.conversationId) return prev;
          return {
            ...prev,
            messages: prev.messages.map((row) =>
              row.id === payload.message.id ? payload.message : row,
            ),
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
    setMobileThreadOpen(true);
    void openConversation(conversationParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open when URL param or inbox loads
  }, [conversationParam, conversations, currentUserId, loading, selectedId]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedId, selected?.messages.length]);

  async function openConversation(id: string, actorId = currentUserId) {
    setSelectedId(id);
    setThreadSearchOpen(false);
    setThreadSearchQuery("");
    setThreadSearchIndex(0);
    setConversations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, unreadCount: 0 } : item,
      ),
    );
    try {
      const detail = await getConversation(id);
      const prevReadAt = actorId ? detail.participantReadAt?.[actorId] : null;
      const prevReadMs = prevReadAt ? new Date(prevReadAt).getTime() : 0;
      setUnreadCutoffMs(
        detail.unreadCount > 0 && Number.isFinite(prevReadMs)
          ? prevReadMs
          : null,
      );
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

  function openGroupManage() {
    if (!selected) return;
    setManageTitle(selected.title);
    setManageAddIds([]);
    setManageAddQuery("");
    setManageOpen(true);
  }

  async function saveGroupName() {
    if (!selected || savingManage) return;
    const next = manageTitle.trim();
    if (!next || next === selected.title) return;
    setSavingManage(true);
    try {
      const detail = await updateGroupConversation(selected.id, { title: next });
      setSelectedDetail(detail);
      void refreshInbox().catch(() => {});
      toast.success("Group renamed", `Now called "${detail.title}".`);
    } catch (error) {
      toast.error(
        "Unable to rename group",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSavingManage(false);
    }
  }

  async function addSelectedMembers() {
    if (!selected || savingManage || manageAddIds.length === 0) return;
    setSavingManage(true);
    try {
      const detail = await addGroupMembers(selected.id, manageAddIds);
      setSelectedDetail(detail);
      setManageAddIds([]);
      setManageAddQuery("");
      void refreshInbox().catch(() => {});
      toast.success("Members added");
    } catch (error) {
      toast.error(
        "Unable to add members",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSavingManage(false);
    }
  }

  async function removeMemberFromGroup(userId: string) {
    if (!selected || savingManage) return;
    const name = staffById.get(userId)?.name ?? "this member";
    setSavingManage(true);
    try {
      const result = await removeGroupMember(selected.id, userId);
      if ("participantUserIds" in result) {
        setSelectedDetail(result);
      }
      void refreshInbox().catch(() => {});
      toast.success("Member removed", `${name} was removed from the group.`);
    } catch (error) {
      toast.error(
        "Unable to remove member",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSavingManage(false);
    }
  }

  async function leaveGroup() {
    if (!selected || !currentUserId || savingManage) return;
    setSavingManage(true);
    try {
      await removeGroupMember(selected.id, currentUserId);
      selectedIdRef.current = "";
      setSelectedId("");
      setSelectedDetail(null);
      setManageOpen(false);
      setConversations((prev) => prev.filter((item) => item.id !== selected.id));
      toast.success("You left the group");
    } catch (error) {
      toast.error(
        "Unable to leave group",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSavingManage(false);
    }
  }

  async function runConfirmedAction() {
    if (!confirmAction || confirmBusy) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.kind === "delete-message") {
        await handleDeleteMessage(confirmAction.messageId);
      } else if (confirmAction.kind === "remove-member") {
        await removeMemberFromGroup(confirmAction.userId);
      } else if (confirmAction.kind === "leave-group") {
        await leaveGroup();
      }
      setConfirmAction(null);
    } finally {
      setConfirmBusy(false);
    }
  }

  async function handleSaveEdit(messageId: string) {
    if (!selected || savingEdit) return;
    const next = editingBody.trim();
    if (!next) {
      toast.error("Empty message", "Message text cannot be empty.");
      return;
    }
    setSavingEdit(true);
    try {
      const updated = await editConversationMessage(selected.id, messageId, next);
      setSelectedDetail((prev) =>
        prev && prev.id === selected.id
          ? {
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === updated.id ? updated : m,
              ),
            }
          : prev,
      );
      setEditingMessageId(null);
      setEditingBody("");
    } catch (error) {
      toast.error(
        "Unable to edit message",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteMessage(messageId: string) {
    if (!selected) return;
    try {
      const updated = await deleteConversationMessage(selected.id, messageId);
      setSelectedDetail((prev) =>
        prev && prev.id === selected.id
          ? {
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === updated.id ? updated : m,
              ),
            }
          : prev,
      );
      if (editingMessageId === messageId) {
        setEditingMessageId(null);
        setEditingBody("");
      }
    } catch (error) {
      toast.error(
        "Unable to delete message",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function handleTogglePin(message: ApiChatMessage) {
    if (!selected) return;
    try {
      const updated = await pinConversationMessage(
        selected.id,
        message.id,
        !message.pinnedAt,
      );
      setSelectedDetail((prev) =>
        prev && prev.id === selected.id
          ? {
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === updated.id ? updated : m,
              ),
            }
          : prev,
      );
      toast.success(
        updated.pinnedAt ? "Message pinned" : "Message unpinned",
        updated.pinnedAt
          ? "Pinned to the top of this conversation."
          : "Removed from pinned messages.",
      );
    } catch (error) {
      toast.error(
        "Unable to update pin",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  useEffect(() => {
    if (!actionMenu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActionMenu(null);
    };
    const onDismiss = () => setActionMenu(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onDismiss);
    window.addEventListener("scroll", onDismiss, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onDismiss);
      window.removeEventListener("scroll", onDismiss, true);
    };
  }, [actionMenu]);

  const SWIPE_REPLY_THRESHOLD = 60;
  const SWIPE_MAX = 84;

  function cancelHoldTimer() {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }

  function startReply(message: ApiChatMessage) {
    setReplyingTo(message);
    setActionMenu(null);
    setReactionPickerMessageId(null);
    textareaRef.current?.focus();
  }

  function handleBubblePointerDown(
    event: ReactPointerEvent<HTMLDivElement>,
    messageId: string,
    mine: boolean,
  ) {
    const bubbleEl = event.currentTarget;
    gestureRef.current = {
      id: messageId,
      x: event.clientX,
      y: event.clientY,
      pointerType: event.pointerType,
      swiping: false,
    };
    cancelHoldTimer();
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      if (gestureRef.current?.swiping) return;
      const rect = bubbleEl.getBoundingClientRect();
      const menuWidth = 160;
      const menuHeight = (mine ? 5 : 3) * 36 + 10;
      const margin = 12;
      const gap = 8;

      let top = rect.top - menuHeight - gap;
      if (top < margin) {
        const belowTop = rect.bottom + gap;
        top =
          belowTop + menuHeight <= window.innerHeight - margin
            ? belowTop
            : Math.max(
                margin,
                Math.min(rect.top, window.innerHeight - menuHeight - margin),
              );
      }

      const rawLeft = mine ? rect.right - menuWidth : rect.left;
      const left = Math.max(
        margin,
        Math.min(rawLeft, window.innerWidth - menuWidth - margin),
      );

      setReactionPickerMessageId(null);
      setActionMenu({ id: messageId, top, left });
    }, 420);
  }

  function handleBubblePointerMove(
    event: ReactPointerEvent<HTMLDivElement>,
    mine: boolean,
  ) {
    const gesture = gestureRef.current;
    if (!gesture) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      cancelHoldTimer();
    }
    if (gesture.pointerType !== "touch") return;
    if (!gesture.swiping) {
      if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return;
      gesture.swiping = true;
    }
    const allowed = mine ? Math.min(0, dx) : Math.max(0, dx);
    const clamped = Math.max(-SWIPE_MAX, Math.min(SWIPE_MAX, allowed));
    setSwipeOffset({ id: gesture.id, dx: clamped });
  }

  function handleBubblePointerEnd(message: ApiChatMessage) {
    cancelHoldTimer();
    const gesture = gestureRef.current;
    gestureRef.current = null;
    if (
      gesture?.swiping &&
      swipeOffset?.id === message.id &&
      Math.abs(swipeOffset.dx) >= SWIPE_REPLY_THRESHOLD
    ) {
      startReply(message);
    }
    setSwipeOffset(null);
  }

  function handleBubblePointerCancel() {
    cancelHoldTimer();
    gestureRef.current = null;
    setSwipeOffset(null);
  }

  async function handleToggleReaction(messageId: string, emoji: string) {
    if (!selected) return;
    setReactionPickerMessageId(null);
    try {
      const updated = await toggleConversationReaction(
        selected.id,
        messageId,
        emoji,
      );
      setSelectedDetail((prev) =>
        prev && prev.id === selected.id
          ? {
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === updated.id ? updated : m,
              ),
            }
          : prev,
      );
    } catch (error) {
      toast.error(
        "Unable to react",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function handleAttachmentSelected(file: File | undefined) {
    if (!file) return;
    if (pendingAttachments.length >= 5) {
      toast.error("Attachment limit", "You can attach up to 5 files per message.");
      return;
    }
    setUploadingAttachment(true);
    try {
      const uploaded = await uploadChatAttachment(file);
      setPendingAttachments((prev) => [...prev, uploaded]);
    } catch (error) {
      toast.error(
        "Upload failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setUploadingAttachment(false);
    }
  }

  async function sendMessage() {
    const body = draft.trim();
    if ((!body && pendingAttachments.length === 0) || !selected || sending) return;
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
      const detail = await sendConversationMessage(selected.id, body, {
        replyToMessageId: replyingTo?.id,
        attachments:
          pendingAttachments.length > 0 ? pendingAttachments : undefined,
      });
      setSelectedDetail(detail);
      playMessageTone("sent");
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
      setReplyingTo(null);
      setPendingAttachments([]);
    } catch (error) {
      toast.error(
        "Unable to send message",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSending(false);
    }
  }

  function resetComposeModal() {
    setComposeOpen(false);
    setComposeMode("direct");
    setComposeQuery("");
    setGroupTitle("");
    setGroupMemberIds([]);
  }

  function toggleGroupMember(memberId: string) {
    setGroupMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
  }

  async function createGroupChat() {
    const title = groupTitle.trim();
    if (!title) {
      toast.error("Group name required", "Enter a name for the group chat.");
      return;
    }
    if (groupMemberIds.length === 0) {
      toast.error(
        "Select members",
        "Choose at least one active company member to add to the group.",
      );
      return;
    }
    setCreatingGroup(true);
    try {
      const detail = await createGroupConversation(title, groupMemberIds);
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
      resetComposeModal();
      toast.success("Group created", `Created "${detail.title}".`);
    } catch (error) {
      toast.error(
        "Unable to create group",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setCreatingGroup(false);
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
      setMobileThreadOpen(true);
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

  const threadSearchMatches = useMemo(() => {
    const q = threadSearchQuery.trim().toLowerCase();
    if (!q || !selectedDetail) return [] as string[];
    return selectedDetail.messages
      .filter((m) => {
        if (m.deletedAt || m.kind === "system") return false;
        if (m.body.toLowerCase().includes(q)) return true;
        return (m.attachments ?? []).some((a) =>
          a.name.toLowerCase().includes(q),
        );
      })
      .map((m) => m.id);
  }, [threadSearchQuery, selectedDetail]);

  const activeSearchMatchId =
    threadSearchMatches.length > 0
      ? threadSearchMatches[
          Math.min(threadSearchIndex, threadSearchMatches.length - 1)
        ]
      : null;

  const firstUnreadMessageId = useMemo(() => {
    if (unreadCutoffMs === null || !selectedDetail || !currentUserId) {
      return null;
    }
    const found = selectedDetail.messages.find(
      (m) =>
        m.kind !== "system" &&
        !m.deletedAt &&
        m.senderId !== currentUserId &&
        new Date(m.sentAt).getTime() > unreadCutoffMs,
    );
    return found?.id ?? null;
  }, [unreadCutoffMs, selectedDetail, currentUserId]);

  function jumpToSearchMatch(nextIndex: number) {
    if (threadSearchMatches.length === 0) return;
    const wrapped =
      (nextIndex + threadSearchMatches.length) % threadSearchMatches.length;
    setThreadSearchIndex(wrapped);
    const id = threadSearchMatches[wrapped];
    const el = document.getElementById(`chat-msg-${id}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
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
      <div
        className={`space-y-6 px-4 lg:px-8 ${
          mobileThreadOpen ? "pt-4 pb-4 lg:pt-8 lg:pb-8" : "pt-8 pb-8"
        }`}
      >
        <div
          className={`${
            mobileThreadOpen ? "hidden lg:grid" : "grid"
          } grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 sm:items-start sm:gap-x-4`}
        >
          <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
            Messages
          </h1>
          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            className="shrink-0 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover sm:row-span-2 sm:px-4 sm:py-2.5 sm:text-sm"
          >
            + New message
          </button>
          <p className="col-span-2 max-w-3xl text-sm text-muted sm:col-span-1 sm:text-base">
            Internal conversations with invited staff and members of your
            company workspace.
          </p>
        </div>

        <section
          className={`overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)] lg:h-[calc(100dvh-6.5rem)] lg:min-h-[540px] ${
            mobileThreadOpen ? "h-[calc(100dvh-7.5rem)]" : ""
          }`}
        >
          <div className="grid h-full min-h-[540px] lg:grid-cols-[340px_minmax(0,1fr)]">
            <aside
              className={`${
                mobileThreadOpen ? "hidden lg:flex" : "flex"
              } min-h-0 flex-col border-b border-border lg:border-r lg:border-b-0`}
            >
              <div className="shrink-0 space-y-3 border-b border-border p-4">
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

              <div className="max-h-[320px] overflow-y-auto lg:min-h-0 lg:max-h-none lg:flex-1">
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
                            onClick={() => {
                              setMobileThreadOpen(true);
                              void openConversation(conversation.id);
                            }}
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
                                <span className="shrink-0 text-[10px] font-medium text-muted/80">
                                  {conversation.lastMessageAt}
                                </span>
                              </span>
                              <span className="mt-0.5 block truncate text-[11px] text-muted/80">
                                {meta.subtitle}
                                {conversation.kind === "group"
                                  ? " · Group"
                                  : ""}
                              </span>
                              <span className="mt-1 block truncate text-xs text-muted">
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

            <div
              className={`${
                mobileThreadOpen ? "flex" : "hidden lg:flex"
              } h-full min-h-0 flex-col`}
            >
              {selected && selectedMeta ? (
                <>
                  <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5 sm:py-4">
                    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => setMobileThreadOpen(false)}
                        aria-label="Back to conversations"
                        className="-ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-navy transition hover:bg-surface lg:hidden"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-5 w-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <path d="m15 18-6-6 6-6" />
                        </svg>
                      </button>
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
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setThreadSearchOpen((prev) => !prev);
                          setThreadSearchQuery("");
                          setThreadSearchIndex(0);
                        }}
                        aria-label="Search in conversation"
                        title="Search in conversation"
                        className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                          threadSearchOpen
                            ? "bg-navy text-white"
                            : "bg-surface text-muted hover:text-navy"
                        }`}
                      >
                        <SearchIcon className="h-3.5 w-3.5" />
                      </button>
                      {selected.kind === "group" ? (
                        <button
                          type="button"
                          onClick={openGroupManage}
                          className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-navy hover:bg-border/60"
                        >
                          {selected.canManage ? "Manage group" : "Group info"}
                        </button>
                      ) : null}
                      <span className="hidden rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted sm:inline-flex">
                        {selectedMeta.roleBadge}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !soundOn;
                          setSoundOn(next);
                          setMessageSoundEnabled(next);
                          if (next) playMessageTone("sent");
                        }}
                        aria-pressed={soundOn}
                        aria-label={soundOn ? "Mute message sounds" : "Unmute message sounds"}
                        title={soundOn ? "Message sounds on" : "Message sounds off"}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-muted hover:text-navy"
                      >
                        {soundOn ? (
                          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <path d="M11 5 6 9H2v6h4l5 4V5z" />
                            <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <path d="M11 5 6 9H2v6h4l5 4V5z" />
                            <path d="m22 9-6 6M16 9l6 6" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  {threadSearchOpen ? (
                    <div className="flex items-center gap-2 border-b border-border bg-surface/60 px-5 py-2">
                      <SearchIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                      <input
                        type="search"
                        value={threadSearchQuery}
                        onChange={(event) => {
                          setThreadSearchQuery(event.target.value);
                          setThreadSearchIndex(0);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            jumpToSearchMatch(
                              event.shiftKey
                                ? threadSearchIndex - 1
                                : threadSearchIndex + 1,
                            );
                          } else if (event.key === "Escape") {
                            setThreadSearchOpen(false);
                            setThreadSearchQuery("");
                          }
                        }}
                        placeholder="Search messages in this chat…"
                        autoFocus
                        className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-white px-2.5 text-xs text-navy outline-none focus:border-primary"
                      />
                      {threadSearchQuery.trim() ? (
                        <span className="shrink-0 text-[11px] text-muted">
                          {threadSearchMatches.length === 0
                            ? "0 matches"
                            : `${Math.min(threadSearchIndex + 1, threadSearchMatches.length)} / ${threadSearchMatches.length}`}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        disabled={threadSearchMatches.length === 0}
                        onClick={() => jumpToSearchMatch(threadSearchIndex - 1)}
                        className="rounded-md border border-border bg-white px-2 py-1 text-[11px] font-semibold text-navy hover:bg-surface disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={threadSearchMatches.length === 0}
                        onClick={() => jumpToSearchMatch(threadSearchIndex + 1)}
                        className="rounded-md border border-border bg-white px-2 py-1 text-[11px] font-semibold text-navy hover:bg-surface disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  ) : null}

                  {(() => {
                    const pinnedMessages = selected.messages.filter(
                      (m) => m.pinnedAt && !m.deletedAt,
                    );
                    if (pinnedMessages.length === 0) return null;
                    const latestPinned =
                      pinnedMessages[pinnedMessages.length - 1];
                    return (
                      <div className="flex items-center justify-between gap-3 border-b border-border bg-primary-soft/40 px-5 py-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            const el = document.getElementById(
                              `chat-msg-${latestPinned.id}`,
                            );
                            el?.scrollIntoView({
                              behavior: "smooth",
                              block: "center",
                            });
                          }}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
                            Pinned
                            {pinnedMessages.length > 1
                              ? ` (${pinnedMessages.length})`
                              : ""}
                          </span>
                          <span className="truncate text-navy">
                            <span className="font-semibold">
                              {latestPinned.senderName}:
                            </span>{" "}
                            {latestPinned.body}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleTogglePin(latestPinned)}
                          className="shrink-0 text-[11px] font-semibold text-muted hover:text-navy"
                        >
                          Unpin
                        </button>
                      </div>
                    );
                  })()}

                  <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-surface/30 px-5 py-5">
                    {selected.messages.length === 0 ? (
                      <div className="flex h-full items-center justify-center">
                        <p className="text-sm text-muted">
                          No messages yet. Say hello to start the conversation.
                        </p>
                      </div>
                    ) : (
                      selected.messages.map((message) => {
                        if (message.kind === "system") {
                          return (
                            <div
                              key={message.id}
                              className="flex justify-center"
                            >
                              <span className="rounded-full bg-surface px-3 py-1 text-center text-xs text-muted">
                                {message.body}
                              </span>
                            </div>
                          );
                        }
                        const mine = message.senderId === currentUserId;
                        const sender = staffById.get(message.senderId);
                        const sentMs = new Date(message.sentAt).getTime();
                        const readByUserIds =
                          mine && Number.isFinite(sentMs)
                            ? Object.entries(selected.participantReadAt ?? {})
                                .filter(
                                  ([uid, readAt]) =>
                                    uid !== currentUserId &&
                                    Boolean(readAt) &&
                                    new Date(readAt as string).getTime() >=
                                      sentMs,
                                )
                                .map(([uid]) => uid)
                            : [];
                        const isRead = readByUserIds.length > 0;
                        const readByNames = readByUserIds
                          .map((uid) => staffById.get(uid)?.name)
                          .filter((name): name is string => Boolean(name));
                        const isSearchHit = activeSearchMatchId === message.id;
                        const showUnreadDivider =
                          firstUnreadMessageId === message.id;
                        const isDeleted = Boolean(message.deletedAt);
                        const isEditing = editingMessageId === message.id;
                        const quotedMessage =
                          message.replyTo ??
                          (message.replyToMessageId
                            ? selected.messages.find(
                                (m) => m.id === message.replyToMessageId,
                              )
                            : null);
                        const reactionEntries = Object.entries(
                          message.reactions ?? {},
                        ).filter(([, users]) => users.length > 0);
                        const showPicker =
                          reactionPickerMessageId === message.id && !isDeleted;
                        const interactive = !isDeleted && !isEditing;
                        const swipeDx =
                          swipeOffset?.id === message.id ? swipeOffset.dx : 0;
                        const menuOpen =
                          actionMenu?.id === message.id && interactive;
                        const messageActions = [
                          {
                            key: "reply",
                            label: "Reply",
                            icon: ReplyIcon,
                            danger: false,
                            run: () => startReply(message),
                          },
                          {
                            key: "react",
                            label: "React",
                            icon: SmileIcon,
                            danger: false,
                            run: () => {
                              setActionMenu(null);
                              setReactionPickerMessageId((prev) =>
                                prev === message.id ? null : message.id,
                              );
                            },
                          },
                          {
                            key: "pin",
                            label: message.pinnedAt ? "Unpin" : "Pin",
                            icon: PinIcon,
                            danger: false,
                            run: () => {
                              setActionMenu(null);
                              void handleTogglePin(message);
                            },
                          },
                          ...(mine
                            ? [
                                {
                                  key: "edit",
                                  label: "Edit",
                                  icon: PencilIcon,
                                  danger: false,
                                  run: () => {
                                    setActionMenu(null);
                                    setEditingMessageId(message.id);
                                    setEditingBody(message.body);
                                  },
                                },
                                {
                                  key: "delete",
                                  label: "Delete",
                                  icon: TrashIcon,
                                  danger: true,
                                  run: () => {
                                    setActionMenu(null);
                                    setConfirmAction({
                                      kind: "delete-message",
                                      messageId: message.id,
                                    });
                                  },
                                },
                              ]
                            : []),
                        ];
                        return (
                          <div key={message.id} id={`chat-msg-${message.id}`}>
                            {showUnreadDivider ? (
                              <div className="my-3 flex items-center gap-3">
                                <span className="h-px flex-1 bg-primary/30" />
                                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                                  Unread messages
                                </span>
                                <span className="h-px flex-1 bg-primary/30" />
                              </div>
                            ) : null}
                            <div
                              className={`group flex ${mine ? "justify-end" : "justify-start"}`}
                            >
                            <div
                              className={`relative flex max-w-[85%] flex-col sm:max-w-[70%] ${
                                mine ? "items-end" : "items-start"
                              }`}
                            >
                              {showPicker ? (
                                <div
                                  className={`mb-1.5 inline-flex items-center gap-1 rounded-full border border-border bg-white px-2 py-1 shadow-[0_8px_24px_rgba(5,28,61,0.14)]`}
                                >
                                  {QUICK_REACTIONS.map((emoji) => (
                                    <button
                                      key={emoji}
                                      type="button"
                                      onClick={() =>
                                        void handleToggleReaction(
                                          message.id,
                                          emoji,
                                        )
                                      }
                                      className="flex h-7 w-7 items-center justify-center rounded-full text-base transition hover:scale-110 hover:bg-surface"
                                    >
                                      {emoji}
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReactionPickerMessageId(null)
                                    }
                                    aria-label="Close reactions"
                                    className="ml-0.5 px-1 text-xs text-muted hover:text-navy"
                                  >
                                    ×
                                  </button>
                                </div>
                              ) : null}
                              {interactive && swipeDx !== 0 ? (
                                <span
                                  aria-hidden
                                  className={`pointer-events-none absolute top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-primary-soft text-primary ${
                                    mine ? "-right-10" : "-left-10"
                                  }`}
                                  style={{
                                    opacity: Math.min(
                                      1,
                                      Math.abs(swipeDx) / SWIPE_REPLY_THRESHOLD,
                                    ),
                                  }}
                                >
                                  <ReplyIcon className="h-4 w-4" />
                                </span>
                              ) : null}
                              {menuOpen && actionMenu ? (
                                <>
                                  <div
                                    aria-hidden
                                    className="fixed inset-0 z-20"
                                    onPointerDown={() => setActionMenu(null)}
                                  />
                                  <div
                                    role="menu"
                                    onPointerDown={(event) =>
                                      event.stopPropagation()
                                    }
                                    style={{
                                      top: actionMenu.top,
                                      left: actionMenu.left,
                                    }}
                                    className="fixed z-30 w-40 overflow-hidden rounded-xl border border-border bg-white py-1 shadow-[0_12px_32px_rgba(5,28,61,0.18)]"
                                  >
                                    {messageActions.map((action) => {
                                      const Icon = action.icon;
                                      return (
                                        <button
                                          key={action.key}
                                          type="button"
                                          role="menuitem"
                                          onClick={action.run}
                                          className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-medium transition hover:bg-surface ${
                                            action.danger
                                              ? "text-danger"
                                              : "text-navy"
                                          }`}
                                        >
                                          <Icon className="h-4 w-4 shrink-0" />
                                          {action.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </>
                              ) : null}
                              <div
                                onPointerDown={(event) => {
                                  if (interactive) {
                                    handleBubblePointerDown(
                                      event,
                                      message.id,
                                      mine,
                                    );
                                  }
                                }}
                                onPointerMove={(event) =>
                                  handleBubblePointerMove(event, mine)
                                }
                                onPointerUp={() =>
                                  handleBubblePointerEnd(message)
                                }
                                onPointerLeave={(event) => {
                                  if (event.pointerType !== "touch") {
                                    handleBubblePointerCancel();
                                  }
                                }}
                                onPointerCancel={handleBubblePointerCancel}
                                style={
                                  swipeDx !== 0
                                    ? { transform: `translateX(${swipeDx}px)` }
                                    : undefined
                                }
                                className={`relative w-full touch-pan-y rounded-2xl px-4 py-3 select-none [-webkit-touch-callout:none] md:select-text ${
                                  swipeDx === 0
                                    ? "transition-transform duration-200"
                                    : ""
                                } ${
                                  mine
                                    ? "bg-primary text-white"
                                    : "border border-border bg-white text-navy"
                                } ${
                                  isSearchHit
                                    ? "ring-2 ring-amber-400 ring-offset-2"
                                    : ""
                                }`}
                              >
                                {interactive ? (
                                  <div
                                    onPointerDown={(event) =>
                                      event.stopPropagation()
                                    }
                                    className={`absolute top-1/2 z-10 hidden -translate-y-1/2 items-center gap-0.5 rounded-full border border-border bg-white p-1 opacity-0 shadow-[0_6px_18px_rgba(5,28,61,0.12)] transition group-hover:opacity-100 md:flex ${
                                      mine ? "right-full mr-2" : "left-full ml-2"
                                    }`}
                                  >
                                    {messageActions.map((action) => {
                                      const Icon = action.icon;
                                      return (
                                        <button
                                          key={action.key}
                                          type="button"
                                          onClick={action.run}
                                          title={action.label}
                                          aria-label={action.label}
                                          className={`flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-surface ${
                                            action.danger
                                              ? "text-danger"
                                              : "text-muted hover:text-navy"
                                          }`}
                                        >
                                          <Icon className="h-3.5 w-3.5" />
                                        </button>
                                      );
                                    })}
                                  </div>
                                ) : null}
                                {!mine && selected.kind === "group" ? (
                                  <p
                                    className={`mb-1 text-xs font-semibold ${
                                      mine ? "text-white/80" : "text-primary"
                                    }`}
                                  >
                                    {message.senderName ??
                                      sender?.name ??
                                      "Staff"}
                                  </p>
                                ) : null}
                                {quotedMessage && !isDeleted ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const el = document.getElementById(
                                        `chat-msg-${quotedMessage.id}`,
                                      );
                                      el?.scrollIntoView({
                                        behavior: "smooth",
                                        block: "center",
                                      });
                                    }}
                                    className={`mb-2 block w-full rounded-lg border-l-2 px-2.5 py-1.5 text-left text-xs ${
                                      mine
                                        ? "border-white/70 bg-white/15 text-white/90"
                                        : "border-primary bg-surface text-navy"
                                    }`}
                                  >
                                    <span className="block font-semibold">
                                      {quotedMessage.senderName}
                                    </span>
                                    <span className="block truncate opacity-85">
                                      {quotedMessage.deletedAt
                                        ? "This message was deleted"
                                        : quotedMessage.body ||
                                          "Sent an attachment"}
                                    </span>
                                  </button>
                                ) : null}
                                {isDeleted ? (
                                  <p
                                    className={`text-sm italic ${
                                      mine ? "text-white/75" : "text-muted"
                                    }`}
                                  >
                                    This message was deleted
                                  </p>
                                ) : isEditing ? (
                                  <div className="space-y-2">
                                    <textarea
                                      value={editingBody}
                                      onChange={(event) =>
                                        setEditingBody(event.target.value)
                                      }
                                      rows={2}
                                      className="w-full resize-none rounded-lg border border-white/30 bg-white px-2.5 py-1.5 text-sm text-navy outline-none"
                                    />
                                    <div className="flex items-center justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingMessageId(null);
                                          setEditingBody("");
                                        }}
                                        className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/25"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="button"
                                        disabled={savingEdit}
                                        onClick={() =>
                                          void handleSaveEdit(message.id)
                                        }
                                        className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-primary hover:bg-white/90 disabled:opacity-50"
                                      >
                                        {savingEdit ? "Saving…" : "Save"}
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    {message.attachments &&
                                    message.attachments.length > 0 ? (
                                      <div className="mb-2 space-y-2">
                                        {message.attachments.map((att, idx) => {
                                          const isImg = att.mimeType
                                            .toLowerCase()
                                            .startsWith("image/");
                                          return isImg ? (
                                            <a
                                              key={`${att.url}-${idx}`}
                                              href={att.url}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="block overflow-hidden rounded-xl"
                                            >
                                              {/* eslint-disable-next-line @next/next/no-img-element -- external Cloudinary attachment */}
                                              <img
                                                src={att.url}
                                                alt={att.name}
                                                className="max-h-56 w-full rounded-xl object-cover"
                                              />
                                            </a>
                                          ) : (
                                            <a
                                              key={`${att.url}-${idx}`}
                                              href={att.url}
                                              target="_blank"
                                              rel="noreferrer"
                                              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                                                mine
                                                  ? "bg-white/15 text-white hover:bg-white/25"
                                                  : "border border-border bg-surface text-navy hover:bg-border/40"
                                              }`}
                                            >
                                              <span className="truncate">
                                                📎 {att.name}
                                              </span>
                                              <span className="shrink-0 opacity-75">
                                                {formatBytes(att.bytes)}
                                              </span>
                                            </a>
                                          );
                                        })}
                                      </div>
                                    ) : null}
                                    {message.body ? (
                                      <p className="text-sm whitespace-pre-wrap">
                                        {renderMessageBody(
                                          message.body,
                                          mentionCandidates,
                                          mine,
                                        )}
                                      </p>
                                    ) : null}
                                  </>
                                )}
                                <div
                                  className={`mt-1 flex flex-wrap items-center gap-1 text-[10px] leading-none ${
                                    mine
                                      ? "justify-end text-white/70"
                                      : "text-muted/80"
                                  }`}
                                >
                                  {message.pinnedAt && !isDeleted ? (
                                    <span
                                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                                        mine
                                          ? "bg-white/20 text-white"
                                          : "bg-primary-soft text-primary"
                                      }`}
                                    >
                                      Pinned
                                    </span>
                                  ) : null}
                                  <span>
                                    {message.sentAtLabel}
                                    {message.editedAt && !isDeleted
                                      ? " · edited"
                                      : ""}
                                  </span>
                                  {mine && !isDeleted ? (
                                    <>
                                      {selected.kind === "group" &&
                                      readByNames.length > 0 ? (
                                        <span
                                          title={`Seen by ${readByNames.join(", ")}`}
                                          className="text-[9px] text-white/75"
                                        >
                                          Seen by{" "}
                                          {readByNames.length <= 2
                                            ? readByNames.join(", ")
                                            : `${readByNames.length}`}
                                        </span>
                                      ) : null}
                                      <span
                                        title={
                                          isRead
                                            ? readByNames.length > 0
                                              ? `Read by ${readByNames.join(", ")}`
                                              : "Read"
                                            : "Delivered"
                                        }
                                        aria-label={isRead ? "Read" : "Delivered"}
                                        className={
                                          isRead
                                            ? "inline-flex items-center rounded-full bg-white/95 px-1 py-0.5 text-[#2563eb]"
                                            : "inline-flex items-center text-white/70"
                                        }
                                      >
                                        <DoubleTickIcon className="h-3 w-3" />
                                      </span>
                                    </>
                                  ) : null}
                                </div>
                              </div>
                              {reactionEntries.length > 0 && !isDeleted ? (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {reactionEntries.map(([emoji, userIds]) => {
                                    const reactedByMe =
                                      userIds.includes(currentUserId);
                                    return (
                                      <button
                                        key={emoji}
                                        type="button"
                                        onClick={() =>
                                          void handleToggleReaction(
                                            message.id,
                                            emoji,
                                          )
                                        }
                                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition ${
                                          reactedByMe
                                            ? "border-primary bg-primary-soft text-primary"
                                            : "border-border bg-white text-navy hover:bg-surface"
                                        }`}
                                      >
                                        <span>{emoji}</span>
                                        <span className="text-[11px] font-semibold">
                                          {userIds.length}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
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

                  <div className="relative shrink-0 border-t border-border bg-white p-4">
                    {replyingTo ? (
                      <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border-l-2 border-primary bg-surface px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <span className="block font-semibold text-navy">
                            Replying to {replyingTo.senderName}
                          </span>
                          <span className="block truncate text-muted">
                            {replyingTo.body || "Sent an attachment"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReplyingTo(null)}
                          aria-label="Cancel reply"
                          className="shrink-0 px-1.5 text-sm font-semibold text-muted hover:text-navy"
                        >
                          ×
                        </button>
                      </div>
                    ) : null}
                    {pendingAttachments.length > 0 ? (
                      <div className="mb-2 flex flex-wrap gap-2">
                        {pendingAttachments.map((att, idx) => (
                          <span
                            key={`${att.url}-${idx}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-navy"
                          >
                            <span className="max-w-[160px] truncate">
                              📎 {att.name}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAttachments((prev) =>
                                  prev.filter((_, i) => i !== idx),
                                )
                              }
                              aria-label={`Remove ${att.name}`}
                              className="font-bold text-muted hover:text-navy"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : null}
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
                      <label
                        title="Attach file or image"
                        className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-white text-muted transition hover:bg-surface hover:text-navy"
                      >
                        {uploadingAttachment ? (
                          <span className="text-[11px] font-semibold">…</span>
                        ) : (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden
                          >
                            <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                          </svg>
                        )}
                        <input
                          type="file"
                          disabled={uploadingAttachment}
                          className="sr-only"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            event.target.value = "";
                            void handleAttachmentSelected(file);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => void sendMessage()}
                        disabled={
                          (!draft.trim() && pendingAttachments.length === 0) ||
                          sending ||
                          uploadingAttachment
                        }
                        aria-label="Send message"
                        title="Send message"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition hover:bg-primary-hover disabled:opacity-50"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <path d="M22 2 11 13" />
                          <path d="m22 2-7 20-4-9-9-4Z" />
                        </svg>
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted/80">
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

      {manageOpen && selected && selected.kind === "group" ? (
        <Modal
          title={selected.canManage ? "Manage group" : "Group info"}
          description={
            selected.canManage
              ? "Rename the group, add or remove members."
              : "Only the group owner can change members or the name."
          }
          size="sm"
          onClose={() => setManageOpen(false)}
        >
          <div>
            <label className="block text-xs font-semibold text-navy">
              Group name
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={manageTitle}
                disabled={!selected.canManage}
                onChange={(event) => setManageTitle(event.target.value)}
                maxLength={200}
                className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-surface disabled:text-muted"
              />
              {selected.canManage ? (
                <button
                  type="button"
                  onClick={() => void saveGroupName()}
                  disabled={
                    savingManage ||
                    !manageTitle.trim() ||
                    manageTitle.trim() === selected.title
                  }
                  className="rounded-xl bg-primary px-3.5 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                >
                  Save
                </button>
              ) : null}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold text-navy">
              Members ({selected.participantUserIds.length})
            </p>
            <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">
              {selected.participantUserIds.map((userId) => {
                const member = staffById.get(userId);
                const isOwner = selected.createdByUserId === userId;
                const isMe = userId === currentUserId;
                return (
                  <li
                    key={userId}
                    className="flex items-center gap-3 rounded-xl px-2 py-2"
                  >
                    <Avatar
                      initials={member?.initials ?? "??"}
                      accent={member?.accent ?? "#59697F"}
                      avatarUrl={member?.avatarUrl}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-navy">
                        {member?.name ?? "Team member"}
                        {isMe ? " (you)" : ""}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {isOwner ? "Owner" : (member?.roleName ?? "Member")}
                      </span>
                    </span>
                    {selected.canManage && !isMe ? (
                      <button
                        type="button"
                        disabled={savingManage}
                        onClick={() =>
                          setConfirmAction({
                            kind: "remove-member",
                            userId,
                            name: member?.name ?? "this member",
                          })
                        }
                        className="text-xs font-semibold text-danger hover:underline disabled:opacity-50"
                      >
                        Remove
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>

          {selected.canManage ? (
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-xs font-semibold text-navy">Add members</p>
              <input
                type="search"
                value={manageAddQuery}
                onChange={(event) => setManageAddQuery(event.target.value)}
                placeholder="Search active company members"
                className="mt-2 h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
              />
              <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                {manageAddCandidates.length === 0 ? (
                  <li className="px-2 py-4 text-center text-xs text-muted">
                    No active members to add.
                  </li>
                ) : (
                  manageAddCandidates.map((member) => {
                    const checked = manageAddIds.includes(member.id);
                    return (
                      <li key={member.id}>
                        <button
                          type="button"
                          onClick={() =>
                            setManageAddIds((prev) =>
                              prev.includes(member.id)
                                ? prev.filter((id) => id !== member.id)
                                : [...prev, member.id],
                            )
                          }
                          className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition ${
                            checked ? "bg-primary-soft/60" : "hover:bg-surface"
                          }`}
                        >
                          <input
                            type="checkbox"
                            readOnly
                            checked={checked}
                            className="h-4 w-4 rounded border-border accent-primary"
                          />
                          <span className="min-w-0 flex-1 truncate text-sm text-navy">
                            {member.name}
                            <span className="text-xs text-muted">
                              {" "}· {member.roleName}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => void addSelectedMembers()}
                  disabled={savingManage || manageAddIds.length === 0}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                >
                  Add {manageAddIds.length > 0 ? manageAddIds.length : ""}{" "}
                  member{manageAddIds.length === 1 ? "" : "s"}
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-5 flex justify-end border-t border-border pt-4">
            <button
              type="button"
              onClick={() =>
                setConfirmAction({
                  kind: "leave-group",
                  title: selected.title,
                })
              }
              disabled={savingManage}
              className="rounded-xl border border-danger/30 px-4 py-2 text-sm font-semibold text-danger hover:bg-danger/5 disabled:opacity-50"
            >
              Leave group
            </button>
          </div>
        </Modal>
      ) : null}

      {composeOpen ? (
        <Modal
          title={
            composeMode === "group"
              ? "Create a group chat"
              : "Start a conversation"
          }
          description={
            composeMode === "group"
              ? "Bring teammates together in a dedicated company channel."
              : "Message any active colleague in your company workspace."
          }
          size="md"
          onClose={resetComposeModal}
        >
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-border bg-surface/70 p-1">
            <button
              type="button"
              onClick={() => setComposeMode("direct")}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
                composeMode === "direct"
                  ? "bg-white text-navy shadow-[0_2px_8px_rgba(5,28,61,0.08)]"
                  : "text-muted hover:text-navy"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>Direct message</span>
            </button>
            <button
              type="button"
              onClick={() => setComposeMode("group")}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
                composeMode === "group"
                  ? "bg-white text-navy shadow-[0_2px_8px_rgba(5,28,61,0.08)]"
                  : "text-muted hover:text-navy"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span>Group chat</span>
            </button>
          </div>

          {composeMode === "group" ? (
            <div className="mb-4 space-y-3 rounded-2xl border border-border bg-surface/40 p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white shadow-sm">
                  {groupTitle.trim()
                    ? groupTitle
                        .trim()
                        .split(/\s+/)
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()
                    : "GR"}
                </div>
                <div className="min-w-0 flex-1">
                  <label className="block text-[11px] font-semibold tracking-wide text-muted uppercase">
                    Group name
                  </label>
                  <input
                    type="text"
                    value={groupTitle}
                    onChange={(event) => setGroupTitle(event.target.value)}
                    placeholder="e.g. Operations Team, Payroll Desk"
                    maxLength={200}
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-white px-3 text-sm font-medium text-navy outline-none placeholder:font-normal placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>
              </div>

              {groupMemberIds.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-2.5">
                  {groupMemberIds.map((id) => {
                    const member = staffById.get(id);
                    if (!member) return null;
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft/70 py-1 pr-2 pl-1.5 text-xs font-semibold text-navy"
                      >
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
                          style={{ backgroundColor: member.accent }}
                        >
                          {member.initials}
                        </span>
                        <span className="max-w-[120px] truncate">
                          {member.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleGroupMember(id)}
                          aria-label={`Remove ${member.name}`}
                          className="ml-0.5 text-muted hover:text-navy"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}

          <label className="relative block">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={composeQuery}
              onChange={(event) => setComposeQuery(event.target.value)}
              placeholder={
                composeMode === "group"
                  ? "Search colleagues to add…"
                  : "Search by name, email or role…"
              }
              className="h-11 w-full rounded-xl border border-border bg-surface/60 pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </label>

          <ul className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-0.5">
            {composeCandidates.length === 0 ? (
              <li className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted">
                No matching company members.
              </li>
            ) : (
              composeCandidates.map((member) => {
                const isActive = member.status === "Active";
                const checked = groupMemberIds.includes(member.id);
                return (
                  <li key={member.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (composeMode === "group") {
                          if (!isActive) {
                            toast.info(
                              "Active members only",
                              `${member.name} must accept their invite before joining a group.`,
                            );
                            return;
                          }
                          toggleGroupMember(member.id);
                        } else {
                          void startDirectChat(member.id);
                        }
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                        composeMode === "group" && checked
                          ? "border-primary/40 bg-primary-soft/50"
                          : "border-transparent hover:border-border hover:bg-surface/60"
                      }`}
                    >
                      <Avatar
                        initials={member.initials}
                        accent={member.accent}
                        online={member.presence === "online"}
                        avatarUrl={member.avatarUrl}
                        size="sm"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-navy">
                            {member.name}
                          </span>
                          <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[10px] font-medium text-muted">
                            {member.roleName}
                          </span>
                        </span>
                        <span className="block truncate text-xs text-muted">
                          {member.email}
                        </span>
                      </span>
                      {composeMode === "group" ? (
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold transition ${
                            checked
                              ? "border-primary bg-primary text-white"
                              : "border-border bg-white text-transparent"
                          }`}
                        >
                          ✓
                        </span>
                      ) : (
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            isActive
                              ? "bg-primary-soft text-primary"
                              : "bg-[#fff4e5] text-warning"
                          }`}
                        >
                          {member.status}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          {composeMode === "group" ? (
            <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
              <span className="text-xs font-medium text-muted">
                {groupMemberIds.length} member
                {groupMemberIds.length === 1 ? "" : "s"} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetComposeModal}
                  className="rounded-xl border border-border bg-white px-3.5 py-2 text-sm font-semibold text-navy hover:bg-surface"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void createGroupChat()}
                  disabled={
                    creatingGroup ||
                    !groupTitle.trim() ||
                    groupMemberIds.length === 0
                  }
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-hover disabled:opacity-50"
                >
                  {creatingGroup ? "Creating…" : "Create group"}
                </button>
              </div>
            </div>
          ) : null}
        </Modal>
      ) : null}

      {confirmAction ? (
        <Modal
          title={
            confirmAction.kind === "delete-message"
              ? "Delete message?"
              : confirmAction.kind === "remove-member"
                ? `Remove ${confirmAction.name}?`
                : `Leave "${confirmAction.title}"?`
          }
          description={
            confirmAction.kind === "delete-message"
              ? "This message will be replaced with a deleted placeholder for everyone in this conversation."
              : confirmAction.kind === "remove-member"
                ? `${confirmAction.name} will lose access to this group chat and its messages.`
                : "You will no longer receive messages from this group unless re-added by the owner."
          }
          size="sm"
          onClose={() => {
            if (!confirmBusy) setConfirmAction(null);
          }}
        >
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={confirmBusy}
              onClick={() => setConfirmAction(null)}
              className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={confirmBusy}
              onClick={() => void runConfirmedAction()}
              className="rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {confirmBusy
                ? "Working…"
                : confirmAction.kind === "delete-message"
                  ? "Delete message"
                  : confirmAction.kind === "remove-member"
                    ? "Remove member"
                    : "Leave group"}
            </button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
