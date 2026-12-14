export const clientIndustryOptions = [
  "Facilities Management",
  "Logistics",
  "Retail",
  "Healthcare",
  "Security Services",
  "Manufacturing",
  "Finance",
  "Agriculture",
  "Oil & Gas",
  "Telecommunications",
  "Hospitality",
  "Other",
] as const;

export const clientStatusOptions = [
  "Active",
  "Inactive",
  "Prospect",
] as const;

export const addClientSteps = [
  {
    id: 1,
    title: "Client details",
    description: "Company profile and addresses",
  },
  {
    id: 2,
    title: "Primary contact",
    description: "Main contact at the client",
  },
  {
    id: 3,
    title: "Review",
    description: "Confirm and create",
  },
] as const;

export type AddClientFormState = {
  name: string;
  industry: string;
  registrationNumber: string;
  status: (typeof clientStatusOptions)[number];
  billingAddress: string;
  operationalAddress: string;
  notes: string;
  contactFirstName: string;
  contactLastName: string;
  contactEmail: string;
  contactPhone: string;
  contactTitle: string;
  contactIsSupervisor: boolean;
};

export const initialAddClientForm: AddClientFormState = {
  name: "",
  industry: "",
  registrationNumber: "",
  status: "Active",
  billingAddress: "",
  operationalAddress: "",
  notes: "",
  contactFirstName: "",
  contactLastName: "",
  contactEmail: "",
  contactPhone: "",
  contactTitle: "",
  contactIsSupervisor: false,
};
