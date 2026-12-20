import type {
  ApiClient,
  ApiClientContact,
  ApiClientStatus,
  ApiContract,
  ApiContractStatus,
} from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { accentForId } from "@/lib/performance-map";
import type {
  ClientRecord,
  ClientStatus,
  ContractStatus,
} from "@/lib/demo-clients";

const STATUS_LABEL: Record<ApiClientStatus, ClientStatus> = {
  active: "Active",
  inactive: "Inactive",
  prospect: "Inactive",
};

const CONTRACT_LABEL: Record<
  NonNullable<ApiClient["contractStatus"]>,
  ContractStatus
> = {
  active: "Active",
  expiring_soon: "Expiring soon",
  ended: "Ended",
  none: "Ended",
};

const CONTRACT_ROW_LABEL: Record<ApiContractStatus, string> = {
  draft: "Draft",
  active: "Active",
  expired: "Expired",
  terminated: "Terminated",
};

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function formatClientDateLabel(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    const day = new Date(`${value.slice(0, 10)}T00:00:00`);
    if (Number.isNaN(day.getTime())) return value;
    return day.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export type ClientContactView = {
  id: string;
  name: string;
  email: string;
  phone: string;
  title: string;
  isPrimary: boolean;
  isSupervisor: boolean;
};

export type ClientContractView = {
  id: string;
  title: string;
  contractType: string;
  status: string;
  startDate: string;
  endDate: string;
  employeeCount: string;
  serviceFee: string;
};

export function mapClientContact(row: ApiClientContact): ClientContactView {
  return {
    id: row.id,
    name: `${row.firstName} ${row.lastName}`.trim(),
    email: row.email?.trim() || "—",
    phone: row.phone?.trim() || "—",
    title: row.title?.trim() || "—",
    isPrimary: Boolean(row.isPrimary),
    isSupervisor: Boolean(row.isSupervisor),
  };
}

export function mapClientContract(row: ApiContract): ClientContractView {
  const currency = row.billingCurrency?.trim() || "NGN";
  const fee =
    row.serviceFee != null && String(row.serviceFee).trim() !== ""
      ? formatMoney(row.serviceFee, currency)
      : "—";
  return {
    id: row.id,
    title: row.title,
    contractType: row.contractType?.trim() || "—",
    status: CONTRACT_ROW_LABEL[row.status] ?? row.status,
    startDate: formatClientDateLabel(row.startDate),
    endDate: formatClientDateLabel(row.endDate),
    employeeCount:
      row.employeeCount != null ? String(row.employeeCount) : "—",
    serviceFee: fee,
  };
}

export function mapClient(row: ApiClient): ClientRecord {
  const created = row.createdAt ?? "";
  return {
    id: row.id,
    name: row.name,
    industry: row.industry?.trim() || "—",
    email: row.primaryContactEmail?.trim() || "—",
    phone: row.primaryContactPhone?.trim() || "—",
    city: row.city?.trim() || "—",
    status: STATUS_LABEL[row.status] ?? "Inactive",
    activeEmployees: row.activeEmployees ?? 0,
    activeContracts: row.activeContracts ?? 0,
    contractStatus: CONTRACT_LABEL[row.contractStatus ?? "none"],
    accountManager: row.primaryContactName?.trim() || "—",
    startDate: formatClientDateLabel(created),
    startDateIso: created ? created.slice(0, 10) : "",
    initials: initialsOf(row.name),
    accent: accentForId(row.id),
  };
}

export function toApiClientStatus(status: ClientStatus): ApiClientStatus {
  return status === "Active" ? "active" : "inactive";
}
