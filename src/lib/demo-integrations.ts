export type IntegrationCategory =
  | "Messaging"
  | "Payroll & Finance"
  | "Attendance"
  | "HR & Productivity"
  | "Developer"
  | "Data import";

export type IntegrationStatus =
  | "Connected"
  | "Not connected"
  | "Needs attention"
  | "Coming soon";

export type IntegrationRecord = {
  id: string;
  slug?: string;
  name: string;
  provider: string;
  category: IntegrationCategory | string;
  description: string;
  status: IntegrationStatus;
  lastSync: string | null;
  lastSyncAt?: string | null;
  accent: string;
  initials: string;
  logoKey?: string | null;
  logoUrl?: string | null;
  features: string[];
  config?: {
    kind?: string;
    providerType?: string;
    importTargets?: string[];
  };
};

export function formatIntegrationLastSync(
  lastSyncAt: string | null | undefined,
  fallback: string | null = null,
) {
  if (!lastSyncAt) return fallback;
  const date = new Date(lastSyncAt);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const integrationCategoryOptions: IntegrationCategory[] = [
  "Messaging",
  "Payroll & Finance",
  "Attendance",
  "HR & Productivity",
  "Developer",
  "Data import",
];

export const integrationStatusOptions: IntegrationStatus[] = [
  "Connected",
  "Not connected",
  "Needs attention",
  "Coming soon",
];

export const demoIntegrations: IntegrationRecord[] = [
  {
    id: "int-email",
    name: "Transactional Email",
    provider: "Workvale Mail",
    category: "Messaging",
    description:
      "Send invites, leave updates, payroll notices, and security alerts by email.",
    status: "Connected",
    lastSync: "Today, 09:12",
    accent: "#08BB1E",
    initials: "EM",
    features: ["Invites", "Leave notices", "Security alerts"],
  },
  {
    id: "int-sms",
    name: "SMS Gateway",
    provider: "Termii / Africa's Talking",
    category: "Messaging",
    description:
      "Deliver one-time codes and urgent workforce alerts over SMS.",
    status: "Not connected",
    lastSync: null,
    accent: "#2857FF",
    initials: "SM",
    features: ["OTP", "Urgent alerts", "Attendance reminders"],
  },
  {
    id: "int-whatsapp",
    name: "WhatsApp Business",
    provider: "Meta WhatsApp Cloud API",
    category: "Messaging",
    description:
      "Notify supervisors and employees on WhatsApp when the channel is enabled.",
    status: "Not connected",
    lastSync: null,
    accent: "#25D366",
    initials: "WA",
    features: ["Supervisor alerts", "Leave updates", "Deployment notices"],
  },
  {
    id: "int-paystack",
    name: "Paystack",
    provider: "Paystack",
    category: "Payroll & Finance",
    description:
      "Collect subscription payments and record client invoice settlements.",
    status: "Needs attention",
    lastSync: "3 days ago",
    accent: "#0BA4DB",
    initials: "PS",
    features: ["Subscription billing", "Invoice payments", "Webhooks"],
  },
  {
    id: "int-flutterwave",
    name: "Flutterwave",
    provider: "Flutterwave",
    category: "Payroll & Finance",
    description:
      "Alternative payment rails for invoices and payouts across Africa.",
    status: "Not connected",
    lastSync: null,
    accent: "#F5A623",
    initials: "FL",
    features: ["Invoice collection", "Multi-currency", "Payouts"],
  },
  {
    id: "int-bank",
    name: "Bank Payouts",
    provider: "Manual / bank file",
    category: "Payroll & Finance",
    description:
      "Export payroll payment files and mark payout status after bank processing.",
    status: "Connected",
    lastSync: "Yesterday, 17:40",
    accent: "#051C3D",
    initials: "BK",
    features: ["Payment files", "Payout status", "Audit trail"],
  },
  {
    id: "int-biometric",
    name: "Biometric Devices",
    provider: "ZKTeco / compatible",
    category: "Attendance",
    description:
      "Sync clock-in events from supported biometric terminals at client sites.",
    status: "Coming soon",
    lastSync: null,
    accent: "#7C3AED",
    initials: "BIO",
    features: ["Clock-in sync", "Device mapping", "Exception flags"],
  },
  {
    id: "int-geo",
    name: "Geo Check-in",
    provider: "Workvale Mobile",
    category: "Attendance",
    description:
      "Allow field staff to submit attendance with location confirmation.",
    status: "Not connected",
    lastSync: null,
    accent: "#0A7C66",
    initials: "GEO",
    features: ["GPS check-in", "Geofencing", "Supervisor review"],
  },
  {
    id: "int-calendar",
    name: "Google Calendar",
    provider: "Google Workspace",
    category: "HR & Productivity",
    description:
      "Sync interviews, training sessions, and key workforce events.",
    status: "Not connected",
    lastSync: null,
    accent: "#DB4437",
    initials: "GC",
    features: ["Interview slots", "Training calendar", "Reminders"],
  },
  {
    id: "int-slack",
    name: "Slack",
    provider: "Slack",
    category: "HR & Productivity",
    description:
      "Post approval and deployment alerts into your operations channels.",
    status: "Coming soon",
    lastSync: null,
    accent: "#4A154B",
    initials: "SL",
    features: ["Channel alerts", "Approval pings", "Incident notices"],
  },
  {
    id: "int-api",
    name: "Company API Access",
    provider: "Workvale API",
    category: "Developer",
    description:
      "Issue API credentials for your internal tools and approved partners.",
    status: "Connected",
    lastSync: "Today, 07:55",
    accent: "#59697F",
    initials: "API",
    features: ["API keys", "Scoped access", "Usage logs"],
  },
  {
    id: "int-webhooks",
    name: "Outbound Webhooks",
    provider: "Workvale Events",
    category: "Developer",
    description:
      "Push employee, deployment, and invoice events to your own endpoints.",
    status: "Not connected",
    lastSync: null,
    accent: "#B45309",
    initials: "WH",
    features: ["Event subscriptions", "Retry policy", "Signing secrets"],
  },
];
