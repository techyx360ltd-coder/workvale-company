import type {
  ApiContract,
  ApiContractDisplayStatus,
  ApiDeployment,
} from "@/lib/api";

export type ContractsDeploymentsTab = "contracts" | "deployments";

export type ContractUiStatus =
  | "Draft"
  | "Active"
  | "Expiring soon"
  | "Expired"
  | "Terminated";

export type DeploymentUiStatus = "Active" | "Ended";

export type ContractRecord = {
  id: string;
  clientId: string;
  reference: string;
  title: string;
  clientCompany: string;
  contractType: string;
  status: ContractUiStatus;
  apiStatus: "draft" | "active" | "expired" | "terminated";
  startDate: string;
  startDateIso: string;
  endDate: string | null;
  endDateIso: string | null;
  renewalDate: string | null;
  renewalDateIso: string | null;
  employeeCount: number;
  deployedCount: number;
  serviceFee: string;
  serviceFeeRaw: string;
  billingCurrency: string;
  paymentTerms: string;
  notes: string;
};

export type DeploymentRecord = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNumber: string;
  jobTitle: string;
  clientId: string;
  clientCompany: string;
  departmentId: string | null;
  department: string;
  locationId: string | null;
  location: string;
  supervisorContactId: string | null;
  supervisor: string | null;
  status: DeploymentUiStatus;
  startDate: string;
  startDateIso: string;
  endDate: string | null;
  endDateIso: string | null;
  expectedEndDate: string | null;
  expectedEndDateIso: string | null;
  billingRate: string;
  billingRateRaw: string;
};

export const contractsDeploymentsTabs: {
  id: ContractsDeploymentsTab;
  label: string;
}[] = [
  { id: "contracts", label: "Contracts" },
  { id: "deployments", label: "Deployments" },
];

export const contractStatusOptions: ContractUiStatus[] = [
  "Draft",
  "Active",
  "Expiring soon",
  "Expired",
  "Terminated",
];

export const deploymentStatusOptions: DeploymentUiStatus[] = [
  "Active",
  "Ended",
];

export const contractTypeOptions = [
  "Outsourcing",
  "Facilities",
  "Security",
  "Logistics",
  "Healthcare Support",
  "Retail Support",
] as const;

const STATUS_FROM_DISPLAY: Record<ApiContractDisplayStatus, ContractUiStatus> = {
  draft: "Draft",
  active: "Active",
  expiring_soon: "Expiring soon",
  expired: "Expired",
  terminated: "Terminated",
};

function formatDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value.includes("T") ? value : `${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatFee(amount: string | null | undefined, currency = "NGN") {
  if (!amount) return "—";
  const num = Number(amount);
  if (Number.isNaN(num)) return amount;
  if (currency === "NGN") {
    return `₦${num.toLocaleString("en-NG")}`;
  }
  return `${currency} ${num.toLocaleString()}`;
}

export function mapApiContract(item: ApiContract): ContractRecord {
  const display = (item.displayStatus ?? item.status) as ApiContractDisplayStatus;
  return {
    id: item.id,
    clientId: item.clientId,
    reference: item.reference ?? item.id.slice(0, 8).toUpperCase(),
    title: item.title,
    clientCompany: item.clientName ?? "—",
    contractType: item.contractType ?? "—",
    status: STATUS_FROM_DISPLAY[display] ?? "Draft",
    apiStatus: item.status,
    startDate: formatDate(item.startDate) ?? "—",
    startDateIso: item.startDate?.slice(0, 10) ?? "",
    endDate: formatDate(item.endDate ?? null),
    endDateIso: item.endDate?.slice(0, 10) ?? null,
    renewalDate: formatDate(item.renewalDate ?? null),
    renewalDateIso: item.renewalDate?.slice(0, 10) ?? null,
    employeeCount: item.employeeCount ?? 0,
    deployedCount: item.deployedCount ?? 0,
    serviceFee: formatFee(item.serviceFee, item.billingCurrency ?? "NGN"),
    serviceFeeRaw: item.serviceFee ?? "",
    billingCurrency: item.billingCurrency ?? "NGN",
    paymentTerms: item.paymentTerms ?? "—",
    notes: item.notes ?? "",
  };
}

export function mapApiDeployment(item: ApiDeployment): DeploymentRecord {
  return {
    id: item.id,
    employeeId: item.employeeId,
    employeeName: item.employeeName,
    employeeNumber: item.employeeNumber,
    jobTitle: item.jobTitle ?? "—",
    clientId: item.clientId,
    clientCompany: item.clientName,
    departmentId: item.departmentId,
    department: item.departmentName ?? "—",
    locationId: item.locationId,
    location: item.locationName ?? "—",
    supervisorContactId: item.supervisorContactId,
    supervisor: item.supervisorName,
    status: item.status === "active" ? "Active" : "Ended",
    startDate: formatDate(item.startDate) ?? "—",
    startDateIso: item.startDate?.slice(0, 10) ?? "",
    endDate: formatDate(item.endDate),
    endDateIso: item.endDate?.slice(0, 10) ?? null,
    expectedEndDate: formatDate(item.expectedEndDate),
    expectedEndDateIso: item.expectedEndDate?.slice(0, 10) ?? null,
    billingRate: formatFee(item.billingRate),
    billingRateRaw: item.billingRate ?? "",
  };
}

/** @deprecated Demo seed retained for reference only. */
export const demoContracts: ContractRecord[] = [];
/** @deprecated Demo seed retained for reference only. */
export const demoDeployments: DeploymentRecord[] = [];
