export type StaffMemberStatus = "Active" | "Invited" | "Suspended";

export type CompanyStaffMember = {
  id: string;
  name: string;
  email: string;
  roleName: string;
  status: StaffMemberStatus;
  initials: string;
  accent: string;
  online?: boolean;
};

/** Current signed-in company user (demo). */
export const currentCompanyUser: CompanyStaffMember = {
  id: "s1",
  name: "Ada Okonkwo",
  email: "ada.okonkwo@workvale.demo",
  roleName: "Company Owner",
  status: "Active",
  initials: "AO",
  accent: "#051C3D",
  online: true,
};

/** Invited company staff/members eligible for internal messaging. */
export const companyStaffMembers: CompanyStaffMember[] = [
  currentCompanyUser,
  {
    id: "s2",
    name: "Tunde Adebayo",
    email: "tunde.adebayo@workvale.demo",
    roleName: "Operations Manager",
    status: "Active",
    initials: "TA",
    accent: "#08BB1E",
    online: true,
  },
  {
    id: "s3",
    name: "Ngozi Eze",
    email: "ngozi.eze@workvale.demo",
    roleName: "HR Manager",
    status: "Active",
    initials: "NE",
    accent: "#2857FF",
    online: false,
  },
  {
    id: "s4",
    name: "Ibrahim Musa",
    email: "ibrahim.musa@workvale.demo",
    roleName: "Payroll Officer",
    status: "Active",
    initials: "IM",
    accent: "#FF9500",
    online: true,
  },
  {
    id: "s5",
    name: "Chioma Nwosu",
    email: "chioma.nwosu@workvale.demo",
    roleName: "Recruiter",
    status: "Invited",
    initials: "CN",
    accent: "#7C3AED",
    online: false,
  },
  {
    id: "s6",
    name: "Samuel Adeyemi",
    email: "samuel.adeyemi@workvale.demo",
    roleName: "Site Lead",
    status: "Active",
    initials: "SA",
    accent: "#0A7C66",
    online: false,
  },
  {
    id: "s7",
    name: "Fatima Abdullahi",
    email: "fatima.abdullahi@workvale.demo",
    roleName: "Finance Officer",
    status: "Suspended",
    initials: "FA",
    accent: "#9B1C1C",
    online: false,
  },
  {
    id: "s8",
    name: "Blessing Okoro",
    email: "blessing.okoro@workvale.demo",
    roleName: "Training Manager",
    status: "Active",
    initials: "BO",
    accent: "#DB2777",
    online: true,
  },
];

export type ConversationKind = "direct" | "group";

export type ChatMessage = {
  id: string;
  senderId: string;
  body: string;
  sentAt: string;
  sentAtLabel: string;
};

export type ConversationRecord = {
  id: string;
  kind: ConversationKind;
  title: string;
  participantIds: string[];
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  messages: ChatMessage[];
};

export const demoConversations: ConversationRecord[] = [
  {
    id: "c1",
    kind: "direct",
    title: "Tunde Adebayo",
    participantIds: ["s1", "s2"],
    lastMessage: "BrightPath VI site needs two extra cleaners tomorrow.",
    lastMessageAt: "10:42 AM",
    unreadCount: 2,
    messages: [
      {
        id: "m1",
        senderId: "s2",
        body: "Morning Ada. Harbor Logistics asked for a redeployment update.",
        sentAt: "2026-12-13T08:15:00",
        sentAtLabel: "8:15 AM",
      },
      {
        id: "m2",
        senderId: "s1",
        body: "Thanks Tunde. Can you send the list of undeployed security officers?",
        sentAt: "2026-12-13T08:22:00",
        sentAtLabel: "8:22 AM",
      },
      {
        id: "m3",
        senderId: "s2",
        body: "Shared in the Ops folder. Also, BrightPath VI site needs two extra cleaners tomorrow.",
        sentAt: "2026-12-13T10:42:00",
        sentAtLabel: "10:42 AM",
      },
    ],
  },
  {
    id: "c2",
    kind: "direct",
    title: "Ngozi Eze",
    participantIds: ["s1", "s3"],
    lastMessage: "Leave approvals for Summit Retail are ready for your review.",
    lastMessageAt: "Yesterday",
    unreadCount: 1,
    messages: [
      {
        id: "m4",
        senderId: "s3",
        body: "Hi Ada — three maternity leave requests came in this week.",
        sentAt: "2026-12-12T14:10:00",
        sentAtLabel: "Yesterday, 2:10 PM",
      },
      {
        id: "m5",
        senderId: "s1",
        body: "Please confirm entitlement balances first.",
        sentAt: "2026-12-12T14:28:00",
        sentAtLabel: "Yesterday, 2:28 PM",
      },
      {
        id: "m6",
        senderId: "s3",
        body: "Done. Leave approvals for Summit Retail are ready for your review.",
        sentAt: "2026-12-12T16:05:00",
        sentAtLabel: "Yesterday, 4:05 PM",
      },
    ],
  },
  {
    id: "c3",
    kind: "group",
    title: "Leadership",
    participantIds: ["s1", "s2", "s3", "s4"],
    lastMessage: "Payroll cut-off is Friday. Please lock attendance by Thursday.",
    lastMessageAt: "Yesterday",
    unreadCount: 0,
    messages: [
      {
        id: "m7",
        senderId: "s1",
        body: "Quick sync: contracts renewals and December payroll.",
        sentAt: "2026-12-12T09:00:00",
        sentAtLabel: "Yesterday, 9:00 AM",
      },
      {
        id: "m8",
        senderId: "s4",
        body: "Payroll cut-off is Friday. Please lock attendance by Thursday.",
        sentAt: "2026-12-12T09:18:00",
        sentAtLabel: "Yesterday, 9:18 AM",
      },
      {
        id: "m9",
        senderId: "s2",
        body: "Noted — Ops will close attendance for all active sites.",
        sentAt: "2026-12-12T09:25:00",
        sentAtLabel: "Yesterday, 9:25 AM",
      },
    ],
  },
  {
    id: "c4",
    kind: "direct",
    title: "Ibrahim Musa",
    participantIds: ["s1", "s4"],
    lastMessage: "November payslips are ready for owner approval.",
    lastMessageAt: "Tue",
    unreadCount: 0,
    messages: [
      {
        id: "m10",
        senderId: "s4",
        body: "November payslips are ready for owner approval.",
        sentAt: "2026-12-09T11:40:00",
        sentAtLabel: "Tue, 11:40 AM",
      },
      {
        id: "m11",
        senderId: "s1",
        body: "I'll review after the leadership sync. Thanks Ibrahim.",
        sentAt: "2026-12-09T12:05:00",
        sentAtLabel: "Tue, 12:05 PM",
      },
    ],
  },
  {
    id: "c5",
    kind: "group",
    title: "Recruitment Desk",
    participantIds: ["s1", "s5", "s3"],
    lastMessage: "Invite pending — Chioma will join once she accepts.",
    lastMessageAt: "Mon",
    unreadCount: 0,
    messages: [
      {
        id: "m12",
        senderId: "s1",
        body: "We invited Chioma as Recruiter. Please add her to hiring updates after she joins.",
        sentAt: "2026-12-08T15:20:00",
        sentAtLabel: "Mon, 3:20 PM",
      },
      {
        id: "m13",
        senderId: "s3",
        body: "Invite pending — Chioma will join once she accepts.",
        sentAt: "2026-12-08T15:33:00",
        sentAtLabel: "Mon, 3:33 PM",
      },
    ],
  },
  {
    id: "c6",
    kind: "direct",
    title: "Samuel Adeyemi",
    participantIds: ["s1", "s6"],
    lastMessage: "Apapa depot coverage looks fine for the weekend.",
    lastMessageAt: "Sun",
    unreadCount: 0,
    messages: [
      {
        id: "m14",
        senderId: "s6",
        body: "Apapa depot coverage looks fine for the weekend.",
        sentAt: "2026-12-07T17:10:00",
        sentAtLabel: "Sun, 5:10 PM",
      },
    ],
  },
];

/** Staff who can be messaged: invited company members who are Active (not suspended). */
export function messageableStaff(excludeId = currentCompanyUser.id) {
  return companyStaffMembers.filter(
    (member) =>
      member.id !== excludeId &&
      (member.status === "Active" || member.status === "Invited"),
  );
}

export function getStaffById(id: string) {
  return companyStaffMembers.find((member) => member.id === id) ?? null;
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
