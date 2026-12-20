import type { ApiOrgUser } from "@/lib/api";

export type StaffMemberStatus = "Active" | "Invited" | "Suspended";

export type StaffPresence = "online" | "away" | "offline";

export type CompanyStaffMember = {
  id: string;
  name: string;
  email: string;
  roleName: string;
  status: StaffMemberStatus;
  presence: StaffPresence;
  initials: string;
  accent: string;
  avatarUrl?: string | null;
};

const ACCENTS = [
  "#051C3D",
  "#08BB1E",
  "#2857FF",
  "#FF9500",
  "#7C3AED",
  "#0A7C66",
  "#DB2777",
  "#9B1C1C",
];

function accentForId(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash + id.charCodeAt(i) * (i + 1)) % ACCENTS.length;
  }
  return ACCENTS[hash] ?? ACCENTS[0];
}

function initialsForName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function mapApiUserToStaff(user: ApiOrgUser): CompanyStaffMember {
  const name =
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.email;
  let status: StaffMemberStatus = "Active";
  if (user.status === "invited") status = "Invited";
  if (user.status === "disabled") status = "Suspended";

  return {
    id: user.id,
    name,
    email: user.email,
    roleName: user.roleName || "Team member",
    status,
    presence: user.presence ?? "offline",
    initials: initialsForName(name),
    accent: accentForId(user.id),
    avatarUrl: user.avatarUrl ?? null,
  };
}

export type MessageInboxFilter = "all" | "unread" | "direct" | "group";

export const messageInboxFilters: {
  id: MessageInboxFilter;
  label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "direct", label: "Direct" },
  { id: "group", label: "Groups" },
];