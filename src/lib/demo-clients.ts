export type ClientStatus = "Active" | "Inactive";
export type ContractStatus = "Active" | "Expiring soon" | "Ended";
export type ClientQuickTab = "all" | "active" | "inactive" | "expiring";

export type ClientRecord = {
  id: string;
  name: string;
  industry: string;
  email: string;
  phone: string;
  city: string;
  status: ClientStatus;
  activeEmployees: number;
  activeContracts: number;
  contractStatus: ContractStatus;
  accountManager: string;
  startDate: string;
  startDateIso: string;
  initials: string;
  accent: string;
};

export const clientQuickTabs: { id: ClientQuickTab; label: string }[] = [
  { id: "all", label: "All Clients" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Inactive" },
  { id: "expiring", label: "Expiring Soon" },
];

export const demoClients: ClientRecord[] = [
  {
    id: "cl1",
    name: "BrightPath Facilities",
    industry: "Facilities Management",
    email: "ops@brightpath.ng",
    phone: "+234 801 220 1144",
    city: "Lagos",
    status: "Active",
    activeEmployees: 186,
    activeContracts: 3,
    contractStatus: "Active",
    accountManager: "Tunde Adebayo",
    startDate: "14 Jan 2025",
    startDateIso: "2025-01-14",
    initials: "BF",
    accent: "#08bb1e",
  },
  {
    id: "cl2",
    name: "Harbor Logistics Ltd",
    industry: "Logistics",
    email: "admin@harborlogistics.com",
    phone: "+234 802 441 9088",
    city: "Lagos",
    status: "Active",
    activeEmployees: 142,
    activeContracts: 2,
    contractStatus: "Active",
    accountManager: "Ngozi Eze",
    startDate: "02 Mar 2025",
    startDateIso: "2025-03-02",
    initials: "HL",
    accent: "#051c3d",
  },
  {
    id: "cl3",
    name: "Summit Retail Group",
    industry: "Retail",
    email: "hr@summitretail.ng",
    phone: "+234 803 119 5520",
    city: "Abuja",
    status: "Active",
    activeEmployees: 98,
    activeContracts: 1,
    contractStatus: "Expiring soon",
    accountManager: "Ibrahim Musa",
    startDate: "18 May 2024",
    startDateIso: "2024-05-18",
    initials: "SR",
    accent: "#ff9500",
  },
  {
    id: "cl4",
    name: "Cedar Health Services",
    industry: "Healthcare",
    email: "partnerships@cedarhealth.ng",
    phone: "+234 805 667 3311",
    city: "Lagos",
    status: "Active",
    activeEmployees: 74,
    activeContracts: 2,
    contractStatus: "Active",
    accountManager: "Ada Okonkwo",
    startDate: "09 Aug 2025",
    startDateIso: "2025-08-09",
    initials: "CH",
    accent: "#08bb1e",
  },
  {
    id: "cl5",
    name: "Northgate Security",
    industry: "Security Services",
    email: "contracts@northgate.ng",
    phone: "+234 809 441 2200",
    city: "Port Harcourt",
    status: "Active",
    activeEmployees: 210,
    activeContracts: 4,
    contractStatus: "Expiring soon",
    accountManager: "Tunde Adebayo",
    startDate: "22 Nov 2023",
    startDateIso: "2023-11-22",
    initials: "NS",
    accent: "#051c3d",
  },
  {
    id: "cl6",
    name: "Apex Manufacturing Co",
    industry: "Manufacturing",
    email: "workforce@apexmfg.com",
    phone: "+234 807 990 4412",
    city: "Ogun",
    status: "Inactive",
    activeEmployees: 0,
    activeContracts: 0,
    contractStatus: "Ended",
    accountManager: "Ngozi Eze",
    startDate: "11 Feb 2024",
    startDateIso: "2024-02-11",
    initials: "AM",
    accent: "#59697f",
  },
  {
    id: "cl7",
    name: "Vista Bank Nigeria",
    industry: "Finance",
    email: "vendor@vistabank.ng",
    phone: "+234 701 334 8890",
    city: "Lagos",
    status: "Active",
    activeEmployees: 56,
    activeContracts: 1,
    contractStatus: "Active",
    accountManager: "Ada Okonkwo",
    startDate: "30 Jun 2025",
    startDateIso: "2025-06-30",
    initials: "VB",
    accent: "#08bb1e",
  },
  {
    id: "cl8",
    name: "GreenFields Agro",
    industry: "Agriculture",
    email: "ops@greenfields.ng",
    phone: "+234 806 221 7788",
    city: "Ibadan",
    status: "Inactive",
    activeEmployees: 0,
    activeContracts: 0,
    contractStatus: "Ended",
    accountManager: "Ibrahim Musa",
    startDate: "04 Sep 2023",
    startDateIso: "2023-09-04",
    initials: "GA",
    accent: "#59697f",
  },
];
