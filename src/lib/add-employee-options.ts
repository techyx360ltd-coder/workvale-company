export const addEmployeeSteps = [
  {
    id: "classification",
    title: "Employee Classification",
    description: "Type and employment arrangement",
  },
  {
    id: "personal",
    title: "Personal Information",
    description: "Identity and contact details",
  },
  {
    id: "employment",
    title: "Employment Details",
    description: "Role, department and dates",
  },
  {
    id: "client",
    title: "Client Assignment",
    description: "Deployment for outsourced staff",
  },
  {
    id: "compensation",
    title: "Compensation & Payroll",
    description: "Salary and bank information",
  },
  {
    id: "documents",
    title: "Documents & Compliance",
    description: "IDs and supporting files",
  },
  {
    id: "emergency",
    title: "Emergency & Additional",
    description: "Emergency contact and notes",
  },
  {
    id: "review",
    title: "Account Access & Review",
    description: "Portal access and confirmation",
  },
] as const;

export type AddEmployeePath = "choice" | "manual" | "invite" | "success";

export type AddEmployeeFormState = {
  // Classification
  category: "Internal" | "Outsourced" | "Candidate";
  employmentArrangement:
    | "Employed by Our Company"
    | "Employed by Client Company"
    | "Contractual Engagement"
    | "Other";
  status: "Active" | "Pending Onboarding" | "Inactive";
  employeeIdMode: "Automatically Generate" | "Manually Enter";
  employeeNumber: string;
  // Personal
  firstName: string;
  middleName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  alternativePhone: string;
  address: string;
  country: string;
  state: string;
  city: string;
  maritalStatus: string;
  nationality: string;
  photoUrl: string;
  photoName: string;
  // Employment
  jobTitle: string;
  departmentId: string;
  departmentName: string;
  employmentType: string;
  hireDate: string;
  probationEndDate: string;
  confirmationDate: string;
  employmentEndDate: string;
  workLocationId: string;
  workLocationName: string;
  qualification: string;
  jobDescription: string;
  grade: string;
  costCentre: string;
  internalNotes: string;
  // Client
  clientId: string;
  clientName: string;
  clientDepartmentId: string;
  clientDepartmentName: string;
  clientLocationId: string;
  clientLocationName: string;
  deploymentJobTitle: string;
  deploymentStartDate: string;
  deploymentExpectedEndDate: string;
  supervisorContactId: string;
  supervisorContactName: string;
  contractId: string;
  contractName: string;
  deploymentNotes: string;
  // Compensation
  salaryFrequency: string;
  basicSalary: string;
  housingAllowance: string;
  transportAllowance: string;
  otherAllowances: string;
  overtimeEligible: string;
  paymentMethod: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  pensionApplicable: string;
  taxNotes: string;
  // Emergency
  emergencyContactName: string;
  emergencyContactRelationship: string;
  emergencyContactPhone: string;
  emergencyContactAltPhone: string;
  emergencyContactAddress: string;
  additionalNotes: string;
  // Portal
  portalAccessEnabled: boolean;
  sendInvitation: boolean;
};

export type PendingDocument = {
  id: string;
  type: string;
  name: string;
  file?: File;
  uploadedUrl?: string;
  mimeType?: string;
  fileSize?: number;
};

export const initialAddEmployeeForm: AddEmployeeFormState = {
  category: "Outsourced",
  employmentArrangement: "Employed by Our Company",
  status: "Active",
  employeeIdMode: "Automatically Generate",
  employeeNumber: "",
  firstName: "",
  middleName: "",
  lastName: "",
  gender: "Prefer not to say",
  dateOfBirth: "",
  email: "",
  phone: "",
  alternativePhone: "",
  address: "",
  country: "Nigeria",
  state: "",
  city: "",
  maritalStatus: "",
  nationality: "Nigerian",
  photoUrl: "",
  photoName: "",
  jobTitle: "",
  departmentId: "",
  departmentName: "",
  employmentType: "Full-time",
  hireDate: "",
  probationEndDate: "",
  confirmationDate: "",
  employmentEndDate: "",
  workLocationId: "",
  workLocationName: "",
  qualification: "",
  jobDescription: "",
  grade: "",
  costCentre: "",
  internalNotes: "",
  clientId: "",
  clientName: "",
  clientDepartmentId: "",
  clientDepartmentName: "",
  clientLocationId: "",
  clientLocationName: "",
  deploymentJobTitle: "",
  deploymentStartDate: "",
  deploymentExpectedEndDate: "",
  supervisorContactId: "",
  supervisorContactName: "",
  contractId: "",
  contractName: "",
  deploymentNotes: "",
  salaryFrequency: "Monthly",
  basicSalary: "",
  housingAllowance: "",
  transportAllowance: "",
  otherAllowances: "",
  overtimeEligible: "No",
  paymentMethod: "Bank Transfer",
  bankName: "",
  accountName: "",
  accountNumber: "",
  pensionApplicable: "Yes",
  taxNotes: "",
  emergencyContactName: "",
  emergencyContactRelationship: "",
  emergencyContactPhone: "",
  emergencyContactAltPhone: "",
  emergencyContactAddress: "",
  additionalNotes: "",
  portalAccessEnabled: false,
  sendInvitation: false,
};

export const DOCUMENT_TYPE_OPTIONS = [
  "Passport Photograph",
  "National Identification Document",
  "Employment Letter",
  "Signed Employment Contract",
  "Curriculum Vitae",
  "Educational Certificates",
  "Professional Certifications",
  "Guarantor Form",
  "Reference Documents",
  "Other Supporting Documents",
] as const;
