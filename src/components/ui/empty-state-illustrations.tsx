/** Greyscale empty-state marks. Keep strokes soft and chrome-neutral. */

import type { ReactElement, ReactNode } from "react";

const svgClass = "h-36 w-[220px] sm:h-40 sm:w-[240px]";

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 200 140"
      className={svgClass}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function PayrollEmptyIllustration() {
  return (
    <Frame>
      <rect x="28" y="28" width="88" height="92" rx="12" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="28" y="28" width="88" height="22" rx="12" fill="#E5E7EB" />
      <rect x="28" y="40" width="88" height="10" fill="#E5E7EB" />
      <circle cx="48" cy="39" r="3.5" fill="#9CA3AF" />
      <circle cx="96" cy="39" r="3.5" fill="#9CA3AF" />
      <rect x="42" y="64" width="14" height="10" rx="2" fill="#D1D5DB" />
      <rect x="62" y="64" width="14" height="10" rx="2" fill="#D1D5DB" />
      <rect x="82" y="64" width="14" height="10" rx="2" fill="#D1D5DB" />
      <rect x="42" y="80" width="14" height="10" rx="2" fill="#D1D5DB" />
      <rect x="62" y="80" width="14" height="10" rx="2" fill="#9CA3AF" />
      <rect x="82" y="80" width="14" height="10" rx="2" fill="#D1D5DB" />
      <rect x="42" y="96" width="14" height="10" rx="2" fill="#D1D5DB" />
      <rect x="62" y="96" width="14" height="10" rx="2" fill="#D1D5DB" />
      <rect x="92" y="18" width="80" height="100" rx="12" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="106" y="34" width="40" height="8" rx="4" fill="#E5E7EB" />
      <rect x="106" y="50" width="52" height="5" rx="2.5" fill="#E5E7EB" />
      <rect x="106" y="62" width="46" height="5" rx="2.5" fill="#E5E7EB" />
      <rect x="106" y="74" width="52" height="5" rx="2.5" fill="#E5E7EB" />
      <rect x="106" y="92" width="28" height="8" rx="4" fill="#9CA3AF" />
      <circle cx="156" cy="40" r="10" fill="#F3F4F6" stroke="#D1D5DB" />
      <path d="M156 34v6l4 2" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" />
    </Frame>
  );
}

export function InvoiceEmptyIllustration() {
  return (
    <Frame>
      <rect x="48" y="16" width="104" height="112" rx="12" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="64" y="32" width="48" height="8" rx="4" fill="#E5E7EB" />
      <rect x="64" y="48" width="72" height="5" rx="2.5" fill="#E5E7EB" />
      <rect x="64" y="60" width="64" height="5" rx="2.5" fill="#E5E7EB" />
      <rect x="64" y="72" width="72" height="5" rx="2.5" fill="#E5E7EB" />
      <path d="M64 92h72M64 100h52" stroke="#E5E7EB" strokeWidth="3" strokeLinecap="round" />
      <rect x="64" y="110" width="36" height="8" rx="4" fill="#9CA3AF" />
      <circle cx="140" cy="36" r="14" fill="#F3F4F6" stroke="#D1D5DB" />
      <text x="140" y="41" textAnchor="middle" fontSize="12" fill="#9CA3AF" fontFamily="system-ui">
        ₦
      </text>
    </Frame>
  );
}

export function BillingEmptyIllustration() {
  return (
    <Frame>
      <rect x="24" y="30" width="84" height="88" rx="12" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="24" y="30" width="84" height="20" rx="12" fill="#E5E7EB" />
      <rect x="24" y="40" width="84" height="10" fill="#E5E7EB" />
      <rect x="36" y="62" width="12" height="9" rx="2" fill="#D1D5DB" />
      <rect x="54" y="62" width="12" height="9" rx="2" fill="#D1D5DB" />
      <rect x="72" y="62" width="12" height="9" rx="2" fill="#9CA3AF" />
      <rect x="36" y="78" width="12" height="9" rx="2" fill="#D1D5DB" />
      <rect x="54" y="78" width="12" height="9" rx="2" fill="#D1D5DB" />
      <rect x="96" y="22" width="80" height="100" rx="12" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="110" y="38" width="44" height="7" rx="3.5" fill="#E5E7EB" />
      <rect x="110" y="54" width="52" height="5" rx="2.5" fill="#E5E7EB" />
      <rect x="110" y="66" width="48" height="5" rx="2.5" fill="#E5E7EB" />
      <rect x="110" y="78" width="52" height="5" rx="2.5" fill="#E5E7EB" />
      <rect x="110" y="98" width="32" height="8" rx="4" fill="#9CA3AF" />
    </Frame>
  );
}

export function EmployeesEmptyIllustration() {
  return (
    <Frame>
      <circle cx="100" cy="42" r="22" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <circle cx="100" cy="36" r="9" fill="#D1D5DB" />
      <path d="M78 58c4-10 14-16 22-16s18 6 22 16" fill="#E5E7EB" />
      <circle cx="58" cy="78" r="16" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <circle cx="58" cy="73" r="6.5" fill="#D1D5DB" />
      <path d="M42 92c3-8 10-12 16-12s13 4 16 12" fill="#E5E7EB" />
      <circle cx="142" cy="78" r="16" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <circle cx="142" cy="73" r="6.5" fill="#D1D5DB" />
      <path d="M126 92c3-8 10-12 16-12s13 4 16 12" fill="#E5E7EB" />
      <rect x="70" y="108" width="60" height="10" rx="5" fill="#E5E7EB" />
    </Frame>
  );
}

export function ClientsEmptyIllustration() {
  return (
    <Frame>
      <rect x="46" y="36" width="108" height="84" rx="10" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="46" y="36" width="108" height="18" rx="10" fill="#E5E7EB" />
      <rect x="46" y="46" width="108" height="8" fill="#E5E7EB" />
      <rect x="62" y="66" width="16" height="14" rx="2" fill="#D1D5DB" />
      <rect x="86" y="66" width="16" height="14" rx="2" fill="#D1D5DB" />
      <rect x="110" y="66" width="16" height="14" rx="2" fill="#D1D5DB" />
      <rect x="62" y="88" width="16" height="14" rx="2" fill="#D1D5DB" />
      <rect x="86" y="88" width="16" height="20" rx="2" fill="#9CA3AF" />
      <rect x="110" y="88" width="16" height="14" rx="2" fill="#D1D5DB" />
      <rect x="36" y="24" width="28" height="20" rx="6" fill="#F3F4F6" stroke="#D1D5DB" />
    </Frame>
  );
}

export function ContractsEmptyIllustration() {
  return (
    <Frame>
      <rect x="40" y="22" width="72" height="96" rx="10" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="54" y="38" width="44" height="6" rx="3" fill="#E5E7EB" />
      <rect x="54" y="52" width="44" height="4" rx="2" fill="#E5E7EB" />
      <rect x="54" y="62" width="36" height="4" rx="2" fill="#E5E7EB" />
      <rect x="54" y="72" width="44" height="4" rx="2" fill="#E5E7EB" />
      <rect x="54" y="92" width="28" height="8" rx="4" fill="#9CA3AF" />
      <rect x="96" y="34" width="64" height="80" rx="10" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <path d="M112 70h32M112 82h24" stroke="#D1D5DB" strokeWidth="3" strokeLinecap="round" />
      <circle cx="144" cy="52" r="10" fill="#FFFFFF" stroke="#9CA3AF" strokeWidth="1.5" />
      <path d="M140 52l3 3 6-7" stroke="#9CA3AF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

export function DeploymentsEmptyIllustration() {
  return (
    <Frame>
      <circle cx="100" cy="62" r="40" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <path
        d="M100 34c-16 0-28 12-28 28 0 20 28 42 28 42s28-22 28-42c0-16-12-28-28-28z"
        fill="#FFFFFF"
        stroke="#D1D5DB"
        strokeWidth="1.5"
      />
      <circle cx="100" cy="60" r="10" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="1.5" />
      <rect x="58" y="112" width="84" height="10" rx="5" fill="#E5E7EB" />
    </Frame>
  );
}

export function DepartmentsEmptyIllustration() {
  return (
    <Frame>
      <rect x="76" y="20" width="48" height="28" rx="8" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
      <path d="M100 48v16M70 84V64h60v20" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="36" y="84" width="44" height="28" rx="8" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="78" y="84" width="44" height="28" rx="8" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="120" y="84" width="44" height="28" rx="8" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
    </Frame>
  );
}

export function LocationsEmptyIllustration() {
  return (
    <Frame>
      <rect x="30" y="30" width="140" height="88" rx="14" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
      <path d="M46 96l28-28 22 16 28-34 30 46" stroke="#E5E7EB" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M118 48c0-8 6-14 14-14s14 6 14 14c0 10-14 22-14 22s-14-12-14-22z"
        fill="#F3F4F6"
        stroke="#9CA3AF"
        strokeWidth="1.5"
      />
      <circle cx="132" cy="48" r="4.5" fill="#9CA3AF" />
    </Frame>
  );
}

export function MessagesEmptyIllustration() {
  return (
    <Frame>
      <rect x="36" y="28" width="90" height="58" rx="14" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
      <path d="M52 86l12-10h62" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="54" y="44" width="54" height="6" rx="3" fill="#E5E7EB" />
      <rect x="54" y="58" width="40" height="6" rx="3" fill="#E5E7EB" />
      <rect x="86" y="70" width="78" height="48" rx="14" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="102" y="86" width="46" height="6" rx="3" fill="#D1D5DB" />
      <rect x="102" y="100" width="34" height="6" rx="3" fill="#D1D5DB" />
    </Frame>
  );
}

export function NotificationsEmptyIllustration() {
  return (
    <Frame>
      <path
        d="M100 28c-18 0-32 14-32 32v18l-10 14h84l-10-14V60c0-18-14-32-32-32z"
        fill="#F3F4F6"
        stroke="#D1D5DB"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M88 100a12 12 0 0024 0" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="100" cy="24" r="5" fill="#E5E7EB" stroke="#D1D5DB" />
      <rect x="60" y="116" width="80" height="8" rx="4" fill="#E5E7EB" />
    </Frame>
  );
}

export function SearchEmptyIllustration() {
  return (
    <Frame>
      <circle cx="88" cy="64" r="32" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
      <circle cx="88" cy="64" r="20" fill="#F3F4F6" stroke="#E5E7EB" strokeWidth="1.5" />
      <path d="M112 88l28 28" stroke="#9CA3AF" strokeWidth="4" strokeLinecap="round" />
      <rect x="48" y="116" width="72" height="8" rx="4" fill="#E5E7EB" />
    </Frame>
  );
}

export function GenericEmptyIllustration() {
  return (
    <Frame>
      <rect x="50" y="28" width="100" height="84" rx="14" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
      <circle cx="100" cy="62" r="16" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <path d="M100 54v16M92 70h16" stroke="#9CA3AF" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="70" y="92" width="60" height="8" rx="4" fill="#E5E7EB" />
    </Frame>
  );
}

export type EmptyStateVariant =
  | "payroll"
  | "invoice"
  | "billing"
  | "employees"
  | "clients"
  | "contracts"
  | "deployments"
  | "departments"
  | "locations"
  | "messages"
  | "notifications"
  | "search"
  | "generic";

const ILLUSTRATIONS: Record<EmptyStateVariant, () => ReactElement> = {
  payroll: PayrollEmptyIllustration,
  invoice: InvoiceEmptyIllustration,
  billing: BillingEmptyIllustration,
  employees: EmployeesEmptyIllustration,
  clients: ClientsEmptyIllustration,
  contracts: ContractsEmptyIllustration,
  deployments: DeploymentsEmptyIllustration,
  departments: DepartmentsEmptyIllustration,
  locations: LocationsEmptyIllustration,
  messages: MessagesEmptyIllustration,
  notifications: NotificationsEmptyIllustration,
  search: SearchEmptyIllustration,
  generic: GenericEmptyIllustration,
};

export function EmptyStateIllustration({
  variant,
}: {
  variant: EmptyStateVariant;
}) {
  const Illustration = ILLUSTRATIONS[variant] ?? GenericEmptyIllustration;
  return <Illustration />;
}

/** Infer a matching illustration from empty-state copy when no variant is passed. */
export function inferEmptyStateVariant(
  title: string,
  description = "",
): EmptyStateVariant {
  const text = `${title} ${description}`.toLowerCase();

  if (
    /\bfilter|match(es)? your|no results|try adjusting|clearing some filters\b/.test(
      text,
    )
  ) {
    return "search";
  }
  if (/\bpayroll|payslip|salary structure\b/.test(text)) return "payroll";
  if (/\binvoice\b/.test(text)) return "invoice";
  if (/\bexpense|reimburs\b/.test(text)) return "billing";
  if (/\bbilling period\b/.test(text)) return "billing";
  if (/\bemployee|workforce|roster|staff\b/.test(text)) return "employees";
  if (/\bclient compan|clients?\b/.test(text)) return "clients";
  if (/\bdeployment|placement\b/.test(text)) return "deployments";
  if (/\bcontract\b/.test(text)) return "contracts";
  if (/\bdepartment\b/.test(text)) return "departments";
  if (/\blocation\b/.test(text)) return "locations";
  if (/\bmessage|conversation|chat\b/.test(text)) return "messages";
  if (/\bnotification|announcement\b/.test(text)) return "notifications";
  return "generic";
}
