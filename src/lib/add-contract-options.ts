import { contractTypeOptions } from "@/lib/demo-contracts-deployments";

export { contractTypeOptions };

export const contractCreateStatusOptions = [
  "Draft",
  "Active",
  "Expired",
  "Terminated",
] as const;

export const billingCurrencyOptions = [
  "NGN",
  "USD",
  "GBP",
  "EUR",
  "GHS",
  "KES",
  "ZAR",
] as const;

export const paymentTermsOptions = [
  "Net 7",
  "Net 15",
  "Net 30",
  "Net 45",
  "Net 60",
  "Due on receipt",
] as const;

export const addContractSteps = [
  {
    id: 1,
    title: "Contract details",
    description: "Client, title, and type",
  },
  {
    id: 2,
    title: "Terms & commercial",
    description: "Dates, headcount, and fees",
  },
  {
    id: 3,
    title: "Review",
    description: "Confirm and create",
  },
] as const;

export type AddContractFormState = {
  clientId: string;
  clientName: string;
  title: string;
  contractType: string;
  status: (typeof contractCreateStatusOptions)[number];
  startDate: string;
  endDate: string;
  renewalDate: string;
  employeeCount: string;
  serviceFee: string;
  billingCurrency: (typeof billingCurrencyOptions)[number];
  paymentTerms: string;
  notes: string;
};

export const initialAddContractForm: AddContractFormState = {
  clientId: "",
  clientName: "",
  title: "",
  contractType: "",
  status: "Draft",
  startDate: "",
  endDate: "",
  renewalDate: "",
  employeeCount: "",
  serviceFee: "",
  billingCurrency: "NGN",
  paymentTerms: "Net 30",
  notes: "",
};

export function toApiContractStatus(
  status: AddContractFormState["status"],
): "draft" | "active" | "expired" | "terminated" {
  return status.toLowerCase().replace(" ", "_") as
    | "draft"
    | "active"
    | "expired"
    | "terminated";
}
