export type OrgStructureStatus = "Active" | "Inactive";
export type OrgStructureScope = "Internal" | "Client";
export type OrgStructureTab = "departments" | "locations";

export type DepartmentRecord = {
  id: string;
  name: string;
  code: string;
  scope: OrgStructureScope;
  clientId?: string | null;
  clientCompany: string | null;
  employeeCount: number;
  status: OrgStructureStatus;
  createdAt: string;
};

export type LocationRecord = {
  id: string;
  name: string;
  code: string;
  scope: OrgStructureScope;
  clientId?: string | null;
  clientCompany: string | null;
  city: string;
  state: string;
  country: string;
  address: string;
  employeeCount: number;
  status: OrgStructureStatus;
  createdAt: string;
};

export const orgStructureTabs: { id: OrgStructureTab; label: string }[] = [
  { id: "departments", label: "Departments" },
  { id: "locations", label: "Locations" },
];

export const orgStructureStatusOptions: OrgStructureStatus[] = [
  "Active",
  "Inactive",
];

export const orgStructureScopeOptions: OrgStructureScope[] = [
  "Internal",
  "Client",
];

export const demoDepartments: DepartmentRecord[] = [
  {
    id: "d1",
    name: "Operations",
    code: "OPS",
    scope: "Internal",
    clientCompany: null,
    employeeCount: 18,
    status: "Active",
    createdAt: "12 Jan 2025",
  },
  {
    id: "d2",
    name: "People Operations",
    code: "PEOPLE",
    scope: "Internal",
    clientCompany: null,
    employeeCount: 9,
    status: "Active",
    createdAt: "12 Jan 2025",
  },
  {
    id: "d3",
    name: "Talent Acquisition",
    code: "TA",
    scope: "Internal",
    clientCompany: null,
    employeeCount: 6,
    status: "Active",
    createdAt: "03 Mar 2025",
  },
  {
    id: "d4",
    name: "Finance Support",
    code: "FIN",
    scope: "Internal",
    clientCompany: null,
    employeeCount: 4,
    status: "Inactive",
    createdAt: "18 Apr 2025",
  },
  {
    id: "d5",
    name: "Facilities",
    code: "FAC",
    scope: "Client",
    clientCompany: "BrightPath Facilities",
    employeeCount: 42,
    status: "Active",
    createdAt: "14 Jan 2025",
  },
  {
    id: "d6",
    name: "Security",
    code: "SEC",
    scope: "Client",
    clientCompany: "BrightPath Facilities",
    employeeCount: 28,
    status: "Active",
    createdAt: "14 Jan 2025",
  },
  {
    id: "d7",
    name: "Logistics",
    code: "LOG",
    scope: "Client",
    clientCompany: "Harbor Logistics Ltd",
    employeeCount: 35,
    status: "Active",
    createdAt: "02 Mar 2025",
  },
  {
    id: "d8",
    name: "Customer Experience",
    code: "CX",
    scope: "Client",
    clientCompany: "Summit Retail Group",
    employeeCount: 22,
    status: "Active",
    createdAt: "18 May 2024",
  },
  {
    id: "d9",
    name: "Front Desk",
    code: "FD",
    scope: "Client",
    clientCompany: "Summit Retail Group",
    employeeCount: 8,
    status: "Active",
    createdAt: "22 Aug 2025",
  },
  {
    id: "d10",
    name: "Clinical Support",
    code: "CLIN",
    scope: "Client",
    clientCompany: "Cedar Health Services",
    employeeCount: 16,
    status: "Active",
    createdAt: "09 Aug 2025",
  },
  {
    id: "d11",
    name: "Production Support",
    code: "PROD",
    scope: "Client",
    clientCompany: "Apex Manufacturing Co",
    employeeCount: 0,
    status: "Inactive",
    createdAt: "11 Feb 2024",
  },
];

export const demoLocations: LocationRecord[] = [
  {
    id: "l1",
    name: "Lagos HQ",
    code: "LOS-HQ",
    scope: "Internal",
    clientCompany: null,
    city: "Lagos",
    state: "Lagos",
    country: "Nigeria",
    address: "12 Adeola Odeku Street, Victoria Island",
    employeeCount: 24,
    status: "Active",
    createdAt: "12 Jan 2025",
  },
  {
    id: "l2",
    name: "Abuja Office",
    code: "ABJ-OFF",
    scope: "Internal",
    clientCompany: null,
    city: "Abuja",
    state: "Abuja (FCT)",
    country: "Nigeria",
    address: "Plot 45, Central Business District",
    employeeCount: 11,
    status: "Active",
    createdAt: "08 Feb 2025",
  },
  {
    id: "l3",
    name: "Victoria Island Site",
    code: "BP-VI",
    scope: "Client",
    clientCompany: "BrightPath Facilities",
    city: "Lagos",
    state: "Lagos",
    country: "Nigeria",
    address: "18 Akin Adesola Street, Victoria Island",
    employeeCount: 36,
    status: "Active",
    createdAt: "14 Jan 2025",
  },
  {
    id: "l4",
    name: "Lekki Site",
    code: "BP-LEK",
    scope: "Client",
    clientCompany: "BrightPath Facilities",
    city: "Lagos",
    state: "Lagos",
    country: "Nigeria",
    address: "Chevron Drive, Lekki Phase 1",
    employeeCount: 19,
    status: "Active",
    createdAt: "21 Mar 2025",
  },
  {
    id: "l5",
    name: "Apapa Depot",
    code: "HL-APA",
    scope: "Client",
    clientCompany: "Harbor Logistics Ltd",
    city: "Lagos",
    state: "Lagos",
    country: "Nigeria",
    address: "Wharf Road, Apapa",
    employeeCount: 41,
    status: "Active",
    createdAt: "02 Mar 2025",
  },
  {
    id: "l6",
    name: "Ikeja Branch",
    code: "SR-IKJ",
    scope: "Client",
    clientCompany: "Summit Retail Group",
    city: "Lagos",
    state: "Lagos",
    country: "Nigeria",
    address: "Allen Avenue, Ikeja",
    employeeCount: 17,
    status: "Active",
    createdAt: "18 May 2024",
  },
  {
    id: "l7",
    name: "Abuja Mall",
    code: "SR-ABJ",
    scope: "Client",
    clientCompany: "Summit Retail Group",
    city: "Abuja",
    state: "Abuja (FCT)",
    country: "Nigeria",
    address: "Jabi Lake Mall, Jabi",
    employeeCount: 12,
    status: "Active",
    createdAt: "22 Aug 2025",
  },
  {
    id: "l8",
    name: "Cedar Lagos Clinic",
    code: "CH-LOS",
    scope: "Client",
    clientCompany: "Cedar Health Services",
    city: "Lagos",
    state: "Lagos",
    country: "Nigeria",
    address: "44 Bourdillon Road, Ikoyi",
    employeeCount: 14,
    status: "Active",
    createdAt: "09 Aug 2025",
  },
  {
    id: "l9",
    name: "Ibadan Plant",
    code: "AX-IBD",
    scope: "Client",
    clientCompany: "Apex Manufacturing Co",
    city: "Ibadan",
    state: "Oyo",
    country: "Nigeria",
    address: "Oluyole Industrial Estate",
    employeeCount: 0,
    status: "Inactive",
    createdAt: "11 Feb 2024",
  },
  {
    id: "l10",
    name: "Remote / Field",
    code: "INT-REM",
    scope: "Internal",
    clientCompany: null,
    city: "Lagos",
    state: "Lagos",
    country: "Nigeria",
    address: "Distributed / work-from-anywhere",
    employeeCount: 5,
    status: "Active",
    createdAt: "01 Jun 2025",
  },
];
