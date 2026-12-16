export type SettingsSectionId =
  | "company-information"
  | "company-branding"
  | "regional-preferences"
  | "employee-settings"
  | "attendance-settings"
  | "leave-settings"
  | "payroll-settings"
  | "billing-settings"
  | "roles-permissions"
  | "security-settings"
  | "my-profile"
  | "subscription-billing"
  | "workspace-modules"
  | "notification-preferences";

export type SettingsNavGroup = {
  id: string;
  label: string;
  items: { id: SettingsSectionId; label: string }[];
};

export const settingsNavGroups: SettingsNavGroup[] = [
  {
    id: "general",
    label: "General",
    items: [
      { id: "company-information", label: "Company Information" },
      { id: "company-branding", label: "Company Branding" },
      { id: "regional-preferences", label: "Regional Preferences" },
    ],
  },
  {
    id: "workspace",
    label: "Workspace Configuration",
    items: [
      { id: "employee-settings", label: "Employee Settings" },
      { id: "attendance-settings", label: "Attendance Settings" },
      { id: "leave-settings", label: "Leave Settings" },
      { id: "payroll-settings", label: "Payroll Settings" },
      { id: "billing-settings", label: "Billing Settings" },
    ],
  },
  {
    id: "access",
    label: "Access & Security",
    items: [
      { id: "roles-permissions", label: "Roles & Permissions" },
      { id: "security-settings", label: "Security Settings" },
    ],
  },
  {
    id: "account",
    label: "Account",
    items: [
      { id: "my-profile", label: "My Profile" },
      { id: "subscription-billing", label: "Subscription & Billing" },
      { id: "workspace-modules", label: "Workspace Modules" },
      { id: "notification-preferences", label: "Notification Preferences" },
    ],
  },
];

export const businessTypeOptions = [
  "Limited Liability Company",
  "Public Limited Company",
  "Sole Proprietorship",
  "Partnership",
  "Other",
] as const;

export const settingsIndustryOptions = [
  "Outsourcing Services",
  "Recruitment & Staffing",
  "Human Resource Consulting",
  "Facilities Management",
  "Security Services",
  "Business Process Outsourcing",
  "Training & Development",
  "Other",
] as const;

export const timeZoneOptions = [
  "Africa/Lagos",
  "Africa/Accra",
  "Africa/Nairobi",
  "Africa/Johannesburg",
  "Europe/London",
  "America/New_York",
] as const;

export const currencyOptions = [
  "NGN – Nigerian Naira",
  "GHS – Ghanaian Cedi",
  "KES – Kenyan Shilling",
  "ZAR – South African Rand",
  "USD – US Dollar",
  "GBP – British Pound",
  "EUR – Euro",
] as const;

export const dateFormatOptions = [
  "DD/MM/YYYY",
  "MM/DD/YYYY",
  "YYYY-MM-DD",
] as const;

export const timeFormatOptions = ["12-hour", "24-hour"] as const;

export const weekStartOptions = [
  "Monday",
  "Sunday",
  "Saturday",
] as const;

export const employeeIdGenerationOptions = [
  "Automatic",
  "Manual",
] as const;

export const employmentTypeOptions = [
  "Internal Employee",
  "Outsourced Employee",
] as const;

export const profileRequiredFieldOptions = [
  "Email",
  "Phone",
  "Date of Birth",
  "Emergency Contact",
  "Job Title",
  "Hire Date",
  "National ID",
] as const;

export const attendanceMethodOptions = [
  "Manual entry",
  "Supervisor submission",
  "Employee self-check-in",
  "Biometric / device (coming soon)",
] as const;

export const workingDayOptions = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const submissionFrequencyOptions = [
  "Daily",
  "Weekly",
  "Per shift",
] as const;

export const leaveTypeOptions = [
  "Annual Leave",
  "Sick Leave",
  "Casual Leave",
  "Maternity Leave",
  "Paternity Leave",
  "Unpaid Leave",
] as const;

export const carryoverRuleOptions = [
  "No carryover",
  "Carry up to 5 days",
  "Carry up to 10 days",
  "Unlimited within year",
] as const;

export const approvalRoleOptions = [
  "Employee",
  "Client Supervisor",
  "Company HR",
  "Operations Manager",
  "Company Owner",
] as const;

export const payrollFrequencyOptions = [
  "Monthly",
  "Weekly",
  "Biweekly",
] as const;

export const salaryMethodOptions = [
  "Fixed monthly salary",
  "Daily rate",
  "Hourly rate",
  "Contract-based",
] as const;

export const overtimeRuleOptions = [
  "1.5x after standard hours",
  "2x on weekends/holidays",
  "Custom rules",
  "Disabled",
] as const;

export const salaryComponentOptions = [
  "Basic Salary",
  "Housing Allowance",
  "Transport Allowance",
  "Other Allowances",
  "Bonuses",
  "Overtime",
  "Deductions",
  "Loans",
  "Reimbursements",
] as const;

export const invoiceGenerationOptions = [
  "Automatic",
  "Manual",
] as const;

export const duePeriodOptions = [
  "7 days",
  "15 days",
  "30 days",
  "45 days",
  "60 days",
] as const;

export const billingModelOptions = [
  "Per Employee Per Month",
  "Fixed Monthly Contract Fee",
  "Recruitment / Placement Fee",
  "Hybrid Billing",
] as const;

export const defaultRoles = [
  {
    name: "Company Owner",
    description: "Full access to the company workspace and billing.",
  },
  {
    name: "HR Manager",
    description: "Employees, leave, attendance, and workforce records.",
  },
  {
    name: "Operations Manager",
    description: "Clients, contracts, deployments, and site operations.",
  },
  {
    name: "Payroll Officer",
    description: "Payroll runs, payslips, and salary components.",
  },
  {
    name: "Finance Officer",
    description: "Client invoicing, receivables, and financial reports.",
  },
  {
    name: "Recruiter",
    description: "Vacancies, candidates, and hiring workflows.",
  },
  {
    name: "Training Manager",
    description: "Training programmes and development records.",
  },
] as const;

export const passwordRequirementOptions = [
  "Minimum 8 characters",
  "Minimum 10 characters with number & symbol",
  "Minimum 12 characters, mixed case, number & symbol",
] as const;

export const sessionTimeoutOptions = [
  "15 minutes",
  "30 minutes",
  "1 hour",
  "4 hours",
  "8 hours",
] as const;

export const notificationCategories = [
  "Employee Activities",
  "Attendance Updates",
  "Leave Requests",
  "Payroll Updates",
  "Recruitment Activities",
  "Contract Expiry Alerts",
  "Invoice & Payment Updates",
  "Security Alerts",
] as const;

export const notificationChannels = [
  "In-App Notifications",
  "Email Notifications",
  "SMS Notifications",
  "WhatsApp Notifications",
] as const;

export type NotificationMatrix = Record<
  (typeof notificationCategories)[number],
  Record<(typeof notificationChannels)[number], boolean>
>;

export function createDefaultNotificationMatrix(): NotificationMatrix {
  const matrix = {} as NotificationMatrix;
  for (const category of notificationCategories) {
    matrix[category] = {
      "In-App Notifications": true,
      "Email Notifications": true,
      "SMS Notifications": category === "Security Alerts",
      "WhatsApp Notifications": false,
    };
  }
  return matrix;
}

/** Demo assumes KYC/verification is approved — locked identity fields. */
export const defaultCompanyKycApproved = true;

export const defaultCompanyInformation = {
  registeredName: "Workvale Demo Outsourcing Ltd",
  tradingName: "Workvale Workforce",
  registrationNumber: "RC-1849203",
  businessType: "Limited Liability Company",
  industry: "Outsourcing Services",
  email: "ops@workvale.demo",
  phone: "+234 801 000 1122",
  website: "https://www.workvale.demo",
  country: "Nigeria",
  state: "Lagos",
  city: "Lagos",
  address: "12 Adeola Odeku Street, Victoria Island, Lagos",
};

/** Fields locked after KYC / company verification approval. */
export const kycLockedCompanyFields = [
  "registeredName",
  "registrationNumber",
  "businessType",
  "industry",
  "email",
] as const;

export const defaultCompanyBranding = {
  logoName: "",
  logoDataUrl: "",
  primaryColour: "#08BB1E",
  secondaryColour: "#051C3D",
  displayName: "Workvale Workforce",
  website: "https://www.workvale.demo",
  welcomeMessage:
    "Welcome to your workspace. Manage employees, clients, and deployments in one place.",
};

export const defaultRegionalPreferences = {
  country: "Nigeria",
  timeZone: "Africa/Lagos",
  currency: "NGN – Nigerian Naira",
  dateFormat: "DD/MM/YYYY",
  timeFormat: "12-hour",
  firstDayOfWeek: "Monday",
};

export const defaultEmployeeSettings = {
  idPrefix: "EMP-",
  idGeneration: "Automatic",
  defaultEmploymentTypes: ["Internal Employee", "Outsourced Employee"],
  requiredFields: ["Email", "Phone", "Job Title", "Hire Date"],
  allowSelfRegistration: false,
  enableSelfServicePortal: true,
  requireDocumentUpload: true,
};

export const defaultAttendanceSettings = {
  trackingMethod: "Supervisor submission",
  workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  workStartTime: "08:00",
  workEndTime: "17:00",
  gracePeriodMinutes: "15",
  overtimeTracking: true,
  submissionFrequency: "Daily",
  correctionApproval: true,
  allowClientSupervisorSubmit: true,
  enableEmployeeSubmit: false,
  requireAbsenceRemarks: true,
};

export const defaultLeaveSettings = {
  leaveTypes: ["Annual Leave", "Sick Leave", "Casual Leave", "Maternity Leave"],
  annualEntitlement: "21",
  carryoverRule: "Carry up to 5 days",
  minimumNoticeDays: "3",
  allowHalfDay: true,
  allowNegativeBalance: false,
  approvalStages: ["Employee", "Client Supervisor", "Company HR"],
};

export const defaultPayrollSettings = {
  frequency: "Monthly",
  cutOffDate: "25",
  paymentDate: "28",
  currency: "NGN – Nigerian Naira",
  salaryMethod: "Fixed monthly salary",
  overtimeRules: "1.5x after standard hours",
  approvalRequired: true,
  payslipGeneration: true,
  salaryComponents: [
    "Basic Salary",
    "Housing Allowance",
    "Transport Allowance",
    "Overtime",
    "Deductions",
  ],
};

export const defaultBillingSettings = {
  invoiceCurrency: "NGN – Nigerian Naira",
  paymentTerms: "Net 30",
  invoicePrefix: "INV-",
  invoiceGeneration: "Automatic",
  duePeriod: "30 days",
  taxConfiguration: "VAT 7.5% (Nigeria)",
  invoiceApprovalRequired: true,
};

export const defaultSecuritySettings = {
  twoFactorEnabled: true,
  passwordRequirements: "Minimum 10 characters with number & symbol",
  sessionTimeout: "1 hour",
  restrictUnknownDevices: true,
  loginActivitySummary: "Last login today at 09:14 from Lagos, NG",
  activeSessionsCount: "3 active sessions",
};

export const defaultSubscriptionBilling = {
  currentPlan: "Professional",
  status: "Active",
  billingCycle: "Annually",
  employeeAllowance: "500",
  employeeUsage: "312",
  nextRenewalDate: "14 Jan 2027",
  subscriptionAmount: "₦2,400,000 / year",
};

export function isSettingsSectionId(value: string): value is SettingsSectionId {
  return settingsNavGroups.some((group) =>
    group.items.some((item) => item.id === value),
  );
}

export function settingsSectionLabel(id: SettingsSectionId): string {
  for (const group of settingsNavGroups) {
    const item = group.items.find((entry) => entry.id === id);
    if (item) return item.label;
  }
  return "Company Settings";
}
