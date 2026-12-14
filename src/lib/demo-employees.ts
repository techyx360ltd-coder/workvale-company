export type EmploymentCategory = "Internal" | "Outsourced" | "Candidate";
export type EmploymentStatus = "Active" | "Inactive" | "Terminated";
export type DeploymentState = "Deployed" | "Undeployed";
export type EmployeeQuickTab =
  | "all"
  | "active"
  | "inactive"
  | "undeployed";

export type EmployeeOnboardingStatus =
  | "draft"
  | "pending_onboarding"
  | "pending_review"
  | "completed"
  | null;

export type EmployeeRecord = {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  initials: string;
  accent: string;
  category: EmploymentCategory;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientCompany: string | null;
  deploymentState: DeploymentState;
  status: EmploymentStatus;
  onboardingStatus?: EmployeeOnboardingStatus;
  startDate: string;
  startDateIso: string;
  dateAdded: string;
  dateAddedIso: string;
};

export const employeeQuickTabs: { id: EmployeeQuickTab; label: string }[] = [
  { id: "all", label: "All Employees" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Inactive" },
  { id: "undeployed", label: "Undeployed" },
];

export const employmentCategoryOptions: EmploymentCategory[] = [
  "Internal",
  "Outsourced",
  "Candidate",
];

export const employmentStatusOptions: EmploymentStatus[] = [
  "Active",
  "Inactive",
  "Terminated",
];

export const deploymentStateOptions: DeploymentState[] = [
  "Deployed",
  "Undeployed",
];

export const demoEmployees: EmployeeRecord[] = [
  {
    id: "e1",
    employeeId: "EMP-00412",
    firstName: "Adebayo",
    lastName: "Oladimeji",
    email: "adebayo.oladimeji@workvale.demo",
    phone: "+234 801 111 2233",
    initials: "AO",
    accent: "#051C3D",
    category: "Internal",
    jobTitle: "Operations Manager",
    department: "Operations",
    workLocation: "Lagos HQ",
    clientCompany: null,
    deploymentState: "Undeployed",
    status: "Active",
    startDate: "03 Mar 2024",
    startDateIso: "2024-03-03",
    dateAdded: "12 Nov 2025",
    dateAddedIso: "2025-11-12",
  },
  {
    id: "e2",
    employeeId: "EMP-00413",
    firstName: "Chiamaka",
    lastName: "Eze",
    email: "chiamaka.eze@workvale.demo",
    phone: "+234 802 444 5566",
    initials: "CE",
    accent: "#08BB1E",
    category: "Outsourced",
    jobTitle: "Customer Service Officer",
    department: "Customer Experience",
    workLocation: "Ikeja Branch",
    clientCompany: "Summit Retail Group",
    deploymentState: "Deployed",
    status: "Active",
    startDate: "14 Jun 2025",
    startDateIso: "2025-06-14",
    dateAdded: "18 Nov 2025",
    dateAddedIso: "2025-11-18",
  },
  {
    id: "e3",
    employeeId: "EMP-00414",
    firstName: "Michael",
    lastName: "Ibrahim",
    email: "michael.ibrahim@workvale.demo",
    phone: "+234 803 777 8899",
    initials: "MI",
    accent: "#59697F",
    category: "Outsourced",
    jobTitle: "Security Officer",
    department: "Security",
    workLocation: "Victoria Island Site",
    clientCompany: "BrightPath Facilities",
    deploymentState: "Deployed",
    status: "Active",
    startDate: "21 Jan 2025",
    startDateIso: "2025-01-21",
    dateAdded: "02 Dec 2025",
    dateAddedIso: "2025-12-02",
  },
  {
    id: "e4",
    employeeId: "EMP-00415",
    firstName: "Fatima",
    lastName: "Abdullahi",
    email: "fatima.abdullahi@workvale.demo",
    phone: "+234 805 222 3344",
    initials: "FA",
    accent: "#2857FF",
    category: "Internal",
    jobTitle: "HR Coordinator",
    department: "People Operations",
    workLocation: "Abuja Office",
    clientCompany: null,
    deploymentState: "Undeployed",
    status: "Active",
    startDate: "08 Jan 2026",
    startDateIso: "2026-01-08",
    dateAdded: "08 Jan 2026",
    dateAddedIso: "2026-01-08",
  },
  {
    id: "e5",
    employeeId: "EMP-00416",
    firstName: "Tunde",
    lastName: "Balogun",
    email: "tunde.balogun@workvale.demo",
    phone: "+234 806 555 6677",
    initials: "TB",
    accent: "#FF9500",
    category: "Outsourced",
    jobTitle: "Facilities Supervisor",
    department: "Production Support",
    workLocation: "Ibadan Plant",
    clientCompany: "Harbor Logistics Ltd",
    deploymentState: "Deployed",
    status: "Inactive",
    startDate: "09 Sep 2024",
    startDateIso: "2024-09-09",
    dateAdded: "22 Jan 2026",
    dateAddedIso: "2026-01-22",
  },
  {
    id: "e6",
    employeeId: "EMP-00417",
    firstName: "Ngozi",
    lastName: "Okeke",
    email: "ngozi.okeke@workvale.demo",
    phone: "+234 807 888 9900",
    initials: "NO",
    accent: "#9B1C1C",
    category: "Outsourced",
    jobTitle: "Payroll Clerk",
    department: "Finance Support",
    workLocation: "Remote",
    clientCompany: null,
    deploymentState: "Undeployed",
    status: "Inactive",
    startDate: "15 Aug 2023",
    startDateIso: "2023-08-15",
    dateAdded: "03 Feb 2026",
    dateAddedIso: "2026-02-03",
  },
  {
    id: "e7",
    employeeId: "EMP-00418",
    firstName: "Samuel",
    lastName: "Adeyemi",
    email: "samuel.adeyemi@workvale.demo",
    phone: "+234 809 121 3434",
    initials: "SA",
    accent: "#051C3D",
    category: "Outsourced",
    jobTitle: "Warehouse Associate",
    department: "Logistics",
    workLocation: "Apapa Depot",
    clientCompany: "Harbor Logistics Ltd",
    deploymentState: "Deployed",
    status: "Active",
    startDate: "19 Feb 2026",
    startDateIso: "2026-02-19",
    dateAdded: "19 Feb 2026",
    dateAddedIso: "2026-02-19",
  },
  {
    id: "e8",
    employeeId: "EMP-00419",
    firstName: "Grace",
    lastName: "Mensah",
    email: "grace.mensah@workvale.demo",
    phone: "+233 24 555 0188",
    initials: "GM",
    accent: "#08BB1E",
    category: "Internal",
    jobTitle: "Recruitment Specialist",
    department: "Talent Acquisition",
    workLocation: "Lagos HQ",
    clientCompany: null,
    deploymentState: "Undeployed",
    status: "Active",
    startDate: "01 Mar 2026",
    startDateIso: "2026-03-01",
    dateAdded: "01 Mar 2026",
    dateAddedIso: "2026-03-01",
  },
  {
    id: "e9",
    employeeId: "EMP-00420",
    firstName: "Ibrahim",
    lastName: "Musa",
    email: "ibrahim.musa@workvale.demo",
    phone: "+234 810 332 1199",
    initials: "IM",
    accent: "#0A7C66",
    category: "Outsourced",
    jobTitle: "Cleaner",
    department: "Facilities",
    workLocation: "Lekki Site",
    clientCompany: "BrightPath Facilities",
    deploymentState: "Deployed",
    status: "Active",
    startDate: "11 Apr 2025",
    startDateIso: "2025-04-11",
    dateAdded: "11 Apr 2025",
    dateAddedIso: "2025-04-11",
  },
  {
    id: "e10",
    employeeId: "EMP-00421",
    firstName: "Blessing",
    lastName: "Okonkwo",
    email: "blessing.okonkwo@workvale.demo",
    phone: "+234 811 998 4400",
    initials: "BO",
    accent: "#7C3AED",
    category: "Candidate",
    jobTitle: "Security Officer",
    department: "Security",
    workLocation: "Pending assignment",
    clientCompany: null,
    deploymentState: "Undeployed",
    status: "Inactive",
    startDate: "05 Dec 2026",
    startDateIso: "2026-12-05",
    dateAdded: "05 Dec 2026",
    dateAddedIso: "2026-12-05",
  },
  {
    id: "e11",
    employeeId: "EMP-00422",
    firstName: "Kelvin",
    lastName: "Ojo",
    email: "kelvin.ojo@workvale.demo",
    phone: "+234 812 667 2211",
    initials: "KO",
    accent: "#B45309",
    category: "Outsourced",
    jobTitle: "Driver",
    department: "Logistics",
    workLocation: "Apapa Depot",
    clientCompany: "Cedar Health Services",
    deploymentState: "Deployed",
    status: "Terminated",
    startDate: "02 Feb 2024",
    startDateIso: "2024-02-02",
    dateAdded: "02 Feb 2024",
    dateAddedIso: "2024-02-02",
  },
  {
    id: "e12",
    employeeId: "EMP-00423",
    firstName: "Amaka",
    lastName: "Nwosu",
    email: "amaka.nwosu@workvale.demo",
    phone: "+234 813 554 7788",
    initials: "AN",
    accent: "#DB2777",
    category: "Outsourced",
    jobTitle: "Receptionist",
    department: "Front Desk",
    workLocation: "Abuja Mall",
    clientCompany: "Summit Retail Group",
    deploymentState: "Deployed",
    status: "Active",
    startDate: "20 Aug 2025",
    startDateIso: "2025-08-20",
    dateAdded: "22 Aug 2025",
    dateAddedIso: "2025-08-22",
  },
];

export function fullName(employee: EmployeeRecord) {
  return `${employee.firstName} ${employee.lastName}`;
}

export function getEmployeeById(id: string) {
  return demoEmployees.find((employee) => employee.id === id) ?? null;
}

export function getEmployeeByNumber(employeeNumber: string) {
  return (
    demoEmployees.find((employee) => employee.employeeId === employeeNumber) ??
    null
  );
}
