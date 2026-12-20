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
  | "account-security"
  | "subscription-billing"
  | "company-verification"
  | "workspace-modules"
  | "notification-preferences";

export type SettingsNavGroup = {
  id: string;
  label: string;
  items: { id: SettingsSectionId; label: string }[];
};

/** Personal sections every signed-in user may open. */
const PERSONAL_SECTIONS = new Set<SettingsSectionId>([
  "my-profile",
  "account-security",
]);

/** Company-wide sections need one of these permissions (the API enforces too). */
const SECTION_PERMISSIONS: Partial<Record<SettingsSectionId, string[]>> = {
  "roles-permissions": ["roles.read"],
};
const DEFAULT_SECTION_PERMISSIONS = ["settings.update"];

export function canOpenSettingsSection(
  id: SettingsSectionId,
  can: (...permissions: string[]) => boolean,
) {
  if (PERSONAL_SECTIONS.has(id)) return true;
  return can(...(SECTION_PERMISSIONS[id] ?? DEFAULT_SECTION_PERMISSIONS));
}

export function visibleSettingsNavGroups(
  can: (...permissions: string[]) => boolean,
): SettingsNavGroup[] {
  return settingsNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canOpenSettingsSection(item.id, can)),
    }))
    .filter((group) => group.items.length > 0);
}

export const settingsNavGroups: SettingsNavGroup[] = [
  {
    id: "general",
    label: "General",
    items: [
      { id: "company-information", label: "Company Information" },
      { id: "company-branding", label: "Company Branding" },
      { id: "regional-preferences", label: "Regional Preferences" },
      { id: "company-verification", label: "Company Verification" },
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
      { id: "account-security", label: "Sign-in & Security" },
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
export type CompanyInformationData = {
  registeredName: string;
  tradingName: string;
  registrationNumber: string;
  businessType: string;
  industry: string;
  email: string;
  phone: string;
  website: string;
  country: string;
  state: string;
  city: string;
  address: string;
};

/** Fields locked after KYC / company verification approval. */
export const kycLockedCompanyFields = [
  "registeredName",
  "registrationNumber",
  "businessType",
  "industry",
  "email",
] as const;

export type CompanyBrandingData = {
  logoName: string;
  logoDataUrl: string;
  primaryColour: string;
  secondaryColour: string;
  displayName: string;
  website: string;
  welcomeMessage: string;
};

export type RegionalPreferencesData = {
  country: string;
  timeZone: string;
  currency: string;
  dateFormat: string;
  timeFormat: string;
  firstDayOfWeek: string;
};

export type EmployeeSettingsData = {
  idPrefix: string;
  idGeneration: string;
  defaultEmploymentTypes: string[];
  requiredFields: string[];
  allowSelfRegistration: boolean;
  enableSelfServicePortal: boolean;
  requireDocumentUpload: boolean;
};

export type AttendanceSettingsData = {
  trackingMethod: string;
  workingDays: string[];
  workStartTime: string;
  workEndTime: string;
  gracePeriodMinutes: string;
  overtimeTracking: boolean;
  submissionFrequency: string;
  correctionApproval: boolean;
  allowClientSupervisorSubmit: boolean;
  enableEmployeeSubmit: boolean;
  requireAbsenceRemarks: boolean;
};

export type LeaveSettingsData = {
  leaveTypes: string[];
  annualEntitlement: string;
  carryoverRule: string;
  minimumNoticeDays: string;
  allowHalfDay: boolean;
  allowNegativeBalance: boolean;
  approvalStages: string[];
};

export type SecuritySettingsData = {
  twoFactorEnabled: boolean;
  passwordRequirements: string;
  sessionTimeout: string;
  restrictUnknownDevices: boolean;
  loginActivitySummary: string;
  activeSessionsCount: string;
};

export type SubscriptionBillingData = {
  currentPlan: string;
  status: string;
  billingCycle: string;
  employeeAllowance: string;
  employeeUsage: string;
  nextRenewalDate: string;
  subscriptionAmount: string;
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
