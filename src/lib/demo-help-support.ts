import type {
  ApiSupportTicket,
  ApiSupportTicketCategory,
  ApiSupportTicketPriority,
  ApiSupportTicketStatus,
} from "@/lib/api";

export type SupportCategory =
  | "Getting started"
  | "Employees"
  | "Clients & Contracts"
  | "Attendance & Leave"
  | "Payroll & Billing"
  | "Access & Security";

export type TicketStatus =
  | "Open"
  | "In progress"
  | "Waiting on company"
  | "Resolved"
  | "Closed";

export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";

export type TicketCategory =
  | "Billing"
  | "Access"
  | "Verification"
  | "Technical"
  | "Account"
  | "Other";

export type SupportArticle = {
  id: string;
  category: SupportCategory;
  question: string;
  answer: string;
};

export type SupportTicketAttachment = {
  fileName: string;
  mimeType: string | null;
  fileSize: number | null;
  downloadPath: string;
};

export type SupportTicketNote = {
  id: string;
  authorName: string;
  body: string;
  fromCompany: boolean;
  createdAt: string;
  createdAtIso: string;
  attachment: SupportTicketAttachment | null;
};

export type SupportTicket = {
  id: string;
  reference: string;
  subject: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requesterName: string;
  requesterEmail: string;
  assigneeName: string | null;
  createdAt: string;
  updatedAt: string;
  updatedAtIso: string;
  notes: SupportTicketNote[];
};

export const supportCategoryOptions: SupportCategory[] = [
  "Getting started",
  "Employees",
  "Clients & Contracts",
  "Attendance & Leave",
  "Payroll & Billing",
  "Access & Security",
];

export const ticketCategoryOptions: TicketCategory[] = [
  "Billing",
  "Access",
  "Verification",
  "Technical",
  "Account",
  "Other",
];

export const ticketPriorityOptions: TicketPriority[] = [
  "Low",
  "Medium",
  "High",
  "Urgent",
];

const CATEGORY_TO_API: Record<TicketCategory, ApiSupportTicketCategory> = {
  Billing: "billing",
  Access: "access",
  Verification: "verification",
  Technical: "technical",
  Account: "account",
  Other: "other",
};

const CATEGORY_FROM_API: Record<ApiSupportTicketCategory, TicketCategory> = {
  billing: "Billing",
  access: "Access",
  verification: "Verification",
  technical: "Technical",
  account: "Account",
  other: "Other",
};

const PRIORITY_TO_API: Record<TicketPriority, ApiSupportTicketPriority> = {
  Low: "low",
  Medium: "medium",
  High: "high",
  Urgent: "urgent",
};

const PRIORITY_FROM_API: Record<ApiSupportTicketPriority, TicketPriority> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

const STATUS_FROM_API: Record<ApiSupportTicketStatus, TicketStatus> = {
  open: "Open",
  in_progress: "In progress",
  waiting_on_company: "Waiting on company",
  resolved: "Resolved",
  closed: "Closed",
};

export function toApiTicketCategory(category: TicketCategory) {
  return CATEGORY_TO_API[category];
}

export function toApiTicketPriority(priority: TicketPriority) {
  return PRIORITY_TO_API[priority];
}

function formatTicketTimestamp(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function mapApiSupportTicket(item: ApiSupportTicket): SupportTicket {
  return {
    id: item.id,
    reference: item.reference,
    subject: item.subject,
    description: item.description,
    category: CATEGORY_FROM_API[item.category],
    priority: PRIORITY_FROM_API[item.priority],
    status: STATUS_FROM_API[item.status],
    requesterName: item.requesterName,
    requesterEmail: item.requesterEmail,
    assigneeName: item.assigneeName,
    createdAt: formatTicketTimestamp(item.createdAt),
    updatedAt: formatTicketTimestamp(item.updatedAt),
    updatedAtIso:
      typeof item.updatedAt === "string"
        ? item.updatedAt
        : new Date(item.updatedAt).toISOString(),
    notes: (item.notes ?? []).map((note) => {
      const createdAtIso =
        typeof note.createdAt === "string"
          ? note.createdAt
          : new Date(note.createdAt).toISOString();
      return {
        id: note.id,
        authorName: note.authorName,
        body: note.body,
        fromCompany: Boolean(note.fromCompany),
        createdAt: formatTicketTimestamp(note.createdAt),
        createdAtIso,
        attachment: note.attachment
          ? {
              fileName: note.attachment.fileName,
              mimeType: note.attachment.mimeType,
              fileSize: note.attachment.fileSize,
              downloadPath: note.attachment.downloadPath,
            }
          : null,
      };
    }),
  };
}

export const demoSupportArticles: SupportArticle[] = [
  {
    id: "h1",
    category: "Getting started",
    question: "How do I invite company staff?",
    answer:
      "Go to Roles & Permissions, open Staff Access, and choose Invite Staff. Invited members set a password from the email link, then appear as Active users in your workspace.",
  },
  {
    id: "h2",
    category: "Getting started",
    question: "Which details are locked after KYC approval?",
    answer:
      "After verification, registered company name, registration number, business type, industry, and official email stay locked in Company Settings. Trading name, phone, website, and address can still be updated.",
  },
  {
    id: "h3",
    category: "Employees",
    question: "How do I import employees in bulk?",
    answer:
      "On Employees, choose Import Employees. Select a category first (Internal, Outsourced, or Candidate), download the matching sample sheet, then upload the completed Excel or CSV file.",
  },
  {
    id: "h4",
    category: "Employees",
    question: "What is the difference between outsourced and deployed?",
    answer:
      "Outsourced is an employment classification. Deployed means an outsourced employee is currently assigned to a client location under a contract. Internal staff are usually undeployed.",
  },
  {
    id: "h5",
    category: "Clients & Contracts",
    question: "How do I add a client company and a contract?",
    answer:
      "Create the client from Client Companies, then add a contract under Contracts & Deployments. Contracts belong to a client and set headcount, term, and commercial defaults used for later deployments.",
  },
  {
    id: "h6",
    category: "Clients & Contracts",
    question: "Can departments and locations belong to a client?",
    answer:
      "Yes. When you add a department or location, choose Internal for your own company or Client and select the client company. Client-scoped records are used when deploying staff.",
  },
  {
    id: "h7",
    category: "Attendance & Leave",
    question: "How do I change who approves leave?",
    answer:
      "Open Approval Workflow and select the leave template, or adjust stages under Company Settings → Leave Settings. Stages run in order, for example Employee → Client Supervisor → Company HR.",
  },
  {
    id: "h8",
    category: "Attendance & Leave",
    question: "Who can submit attendance?",
    answer:
      "Company Settings → Attendance Settings controls the tracking method, working days, grace period, and whether client supervisors or employees can submit attendance.",
  },
  {
    id: "h9",
    category: "Payroll & Billing",
    question: "Are payroll salary components fixed?",
    answer:
      "No. Payroll Settings stores company-wide defaults. Individual employees and client contracts can use different salary arrangements when payroll runs are processed.",
  },
  {
    id: "h10",
    category: "Payroll & Billing",
    question: "Where do client billing models live?",
    answer:
      "Billing Settings holds company defaults such as invoice prefix, currency, and payment terms. The billing model itself (per employee, fixed fee, placement, or hybrid) is set on each client contract.",
  },
  {
    id: "h11",
    category: "Access & Security",
    question: "Who can I message inside the company?",
    answer:
      "Messages are limited to invited company staff. Active members can chat immediately. Pending invites cannot be messaged until they accept, and suspended users cannot receive messages.",
  },
  {
    id: "h12",
    category: "Access & Security",
    question: "How do custom roles work?",
    answer:
      "System roles are seeded defaults. Create a custom role from Roles & Permissions and enable only the modules that role should access. Company Owner keeps full access.",
  },
];

export const supportChannels = [
  {
    title: "Email support",
    detail: "support@workvale.com",
    hint: "We reply within one business day on Professional plans.",
  },
  {
    title: "Help centre hours",
    detail: "Mon–Fri, 8:00–17:00 WAT",
    hint: "Africa/Lagos. Urgent security issues are prioritised.",
  },
  {
    title: "Workspace status",
    detail: "All systems operational",
    hint: "Messaging, payroll, and attendance services are available.",
  },
] as const;
