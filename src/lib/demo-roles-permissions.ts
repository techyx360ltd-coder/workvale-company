export type RoleKind = "System" | "Custom";
export type RoleStatus = "Active" | "Inactive";

export type PermissionGroupId =
  | "users"
  | "clients"
  | "employees"
  | "deployments"
  | "org_structure"
  | "settings"
  | "finance"
  | "recruitment";

export type PermissionDef = {
  id: string;
  label: string;
  description: string;
  group: PermissionGroupId;
};

export type RoleRecord = {
  id: string;
  name: string;
  description: string;
  kind: RoleKind;
  status: RoleStatus;
  memberCount: number;
  permissionIds: string[];
  updatedAt: string;
};

export type StaffAccessRecord = {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  status: "Active" | "Invited" | "Suspended";
  lastActive: string;
  initials: string;
  accent: string;
};

export const permissionGroups: {
  id: PermissionGroupId;
  label: string;
}[] = [
  { id: "users", label: "Users & Access" },
  { id: "clients", label: "Client Companies" },
  { id: "employees", label: "Employees" },
  { id: "deployments", label: "Contracts & Deployments" },
  { id: "org_structure", label: "Departments & Locations" },
  { id: "settings", label: "Settings & Administration" },
  { id: "finance", label: "Payroll & Finance" },
  { id: "recruitment", label: "Recruitment" },
];

export const permissionCatalog: PermissionDef[] = [
  {
    id: "users.read",
    label: "View users",
    description: "See company staff and invites",
    group: "users",
  },
  {
    id: "users.invite",
    label: "Invite users",
    description: "Send invitations to new staff",
    group: "users",
  },
  {
    id: "users.update",
    label: "Manage users",
    description: "Update staff profiles and access",
    group: "users",
  },
  {
    id: "roles.read",
    label: "View roles",
    description: "See roles and permission assignments",
    group: "users",
  },
  {
    id: "roles.manage",
    label: "Manage roles",
    description: "Create and edit roles and permissions",
    group: "users",
  },
  {
    id: "clients.read",
    label: "View clients",
    description: "Browse client companies",
    group: "clients",
  },
  {
    id: "clients.create",
    label: "Create clients",
    description: "Add new client companies",
    group: "clients",
  },
  {
    id: "clients.update",
    label: "Update clients",
    description: "Edit client profiles and contacts",
    group: "clients",
  },
  {
    id: "employees.read",
    label: "View employees",
    description: "Browse employee records",
    group: "employees",
  },
  {
    id: "employees.create",
    label: "Create employees",
    description: "Add or import employees",
    group: "employees",
  },
  {
    id: "employees.update",
    label: "Update employees",
    description: "Edit employee profiles and documents",
    group: "employees",
  },
  {
    id: "deployments.read",
    label: "View deployments",
    description: "See contracts and placements",
    group: "deployments",
  },
  {
    id: "deployments.manage",
    label: "Manage deployments",
    description: "Deploy, reassign, and end placements",
    group: "deployments",
  },
  {
    id: "org_structure.manage",
    label: "Manage org structure",
    description: "Create departments and locations",
    group: "org_structure",
  },
  {
    id: "settings.update",
    label: "Update settings",
    description: "Change company and workspace settings",
    group: "settings",
  },
  {
    id: "audit.read",
    label: "View audit logs",
    description: "Review security and activity history",
    group: "settings",
  },
  {
    id: "payroll.read",
    label: "View payroll",
    description: "See payroll runs and payslips",
    group: "finance",
  },
  {
    id: "payroll.manage",
    label: "Manage payroll",
    description: "Prepare and approve payroll",
    group: "finance",
  },
  {
    id: "billing.read",
    label: "View billing",
    description: "See client invoices and receivables",
    group: "finance",
  },
  {
    id: "billing.manage",
    label: "Manage billing",
    description: "Create and send client invoices",
    group: "finance",
  },
  {
    id: "recruitment.read",
    label: "View recruitment",
    description: "See vacancies and candidates",
    group: "recruitment",
  },
  {
    id: "recruitment.manage",
    label: "Manage recruitment",
    description: "Create jobs and advance candidates",
    group: "recruitment",
  },
];

const allPermissionIds = permissionCatalog.map((item) => item.id);

export const demoRoles: RoleRecord[] = [
  {
    id: "role-owner",
    name: "Company Owner",
    description: "Full access to the company workspace and billing.",
    kind: "System",
    status: "Active",
    memberCount: 2,
    permissionIds: allPermissionIds,
    updatedAt: "01 Nov 2026",
  },
  {
    id: "role-hr",
    name: "HR Manager",
    description: "Employees, leave, attendance, and workforce records.",
    kind: "System",
    status: "Active",
    memberCount: 4,
    permissionIds: [
      "users.read",
      "users.invite",
      "users.update",
      "roles.read",
      "clients.read",
      "employees.read",
      "employees.create",
      "employees.update",
      "deployments.read",
      "deployments.manage",
      "org_structure.manage",
    ],
    updatedAt: "12 Nov 2026",
  },
  {
    id: "role-ops",
    name: "Operations Manager",
    description: "Clients, contracts, deployments, and site operations.",
    kind: "System",
    status: "Active",
    memberCount: 3,
    permissionIds: [
      "users.read",
      "clients.read",
      "clients.create",
      "clients.update",
      "employees.read",
      "deployments.read",
      "deployments.manage",
      "org_structure.manage",
    ],
    updatedAt: "18 Nov 2026",
  },
  {
    id: "role-payroll",
    name: "Payroll Officer",
    description: "Payroll runs, payslips, and salary components.",
    kind: "System",
    status: "Active",
    memberCount: 2,
    permissionIds: [
      "users.read",
      "employees.read",
      "deployments.read",
      "payroll.read",
      "payroll.manage",
    ],
    updatedAt: "20 Nov 2026",
  },
  {
    id: "role-finance",
    name: "Finance Officer",
    description: "Client invoicing, receivables, and financial reports.",
    kind: "System",
    status: "Active",
    memberCount: 2,
    permissionIds: [
      "clients.read",
      "employees.read",
      "billing.read",
      "billing.manage",
      "payroll.read",
    ],
    updatedAt: "22 Nov 2026",
  },
  {
    id: "role-recruiter",
    name: "Recruiter",
    description: "Vacancies, candidates, and hiring workflows.",
    kind: "System",
    status: "Active",
    memberCount: 3,
    permissionIds: [
      "employees.read",
      "employees.create",
      "recruitment.read",
      "recruitment.manage",
    ],
    updatedAt: "25 Nov 2026",
  },
  {
    id: "role-training",
    name: "Training Manager",
    description: "Training programmes and development records.",
    kind: "System",
    status: "Active",
    memberCount: 1,
    permissionIds: ["employees.read", "users.read"],
    updatedAt: "28 Nov 2026",
  },
  {
    id: "role-site-lead",
    name: "Site Lead",
    description: "Custom role for senior supervisors at major client sites.",
    kind: "Custom",
    status: "Active",
    memberCount: 5,
    permissionIds: [
      "employees.read",
      "deployments.read",
      "clients.read",
    ],
    updatedAt: "05 Dec 2026",
  },
  {
    id: "role-auditor",
    name: "Internal Auditor",
    description: "Read-only access for compliance reviews.",
    kind: "Custom",
    status: "Inactive",
    memberCount: 0,
    permissionIds: [
      "users.read",
      "roles.read",
      "clients.read",
      "employees.read",
      "deployments.read",
      "audit.read",
      "billing.read",
      "payroll.read",
    ],
    updatedAt: "08 Dec 2026",
  },
];

export const demoStaffAccess: StaffAccessRecord[] = [
  {
    id: "s1",
    name: "Ada Okonkwo",
    email: "ada.okonkwo@workvale.demo",
    roleId: "role-owner",
    roleName: "Company Owner",
    status: "Active",
    lastActive: "Today, 09:14",
    initials: "AO",
    accent: "#051C3D",
  },
  {
    id: "s2",
    name: "Tunde Adebayo",
    email: "tunde.adebayo@workvale.demo",
    roleId: "role-ops",
    roleName: "Operations Manager",
    status: "Active",
    lastActive: "Today, 08:41",
    initials: "TA",
    accent: "#08BB1E",
  },
  {
    id: "s3",
    name: "Ngozi Eze",
    email: "ngozi.eze@workvale.demo",
    roleId: "role-hr",
    roleName: "HR Manager",
    status: "Active",
    lastActive: "Yesterday, 16:22",
    initials: "NE",
    accent: "#2857FF",
  },
  {
    id: "s4",
    name: "Ibrahim Musa",
    email: "ibrahim.musa@workvale.demo",
    roleId: "role-payroll",
    roleName: "Payroll Officer",
    status: "Active",
    lastActive: "Yesterday, 11:05",
    initials: "IM",
    accent: "#FF9500",
  },
  {
    id: "s5",
    name: "Chioma Nwosu",
    email: "chioma.nwosu@workvale.demo",
    roleId: "role-recruiter",
    roleName: "Recruiter",
    status: "Invited",
    lastActive: "Invite pending",
    initials: "CN",
    accent: "#7C3AED",
  },
  {
    id: "s6",
    name: "Samuel Adeyemi",
    email: "samuel.adeyemi@workvale.demo",
    roleId: "role-site-lead",
    roleName: "Site Lead",
    status: "Active",
    lastActive: "2 days ago",
    initials: "SA",
    accent: "#0A7C66",
  },
  {
    id: "s7",
    name: "Fatima Abdullahi",
    email: "fatima.abdullahi@workvale.demo",
    roleId: "role-finance",
    roleName: "Finance Officer",
    status: "Suspended",
    lastActive: "12 Nov 2026",
    initials: "FA",
    accent: "#9B1C1C",
  },
];

export type RolesPageTab = "roles" | "staff";

export const rolesPageTabs: { id: RolesPageTab; label: string }[] = [
  { id: "roles", label: "Roles" },
  { id: "staff", label: "Staff Access" },
];
