import type { AddEmployeeFormState } from "@/lib/add-employee-options";
import type {
  ApiEmployeeCategory,
  ApiEmployeeGender,
  ApiEmploymentArrangement,
  ApiEmploymentType,
  ApiMaritalStatus,
  ApiOnboardingStatus,
  CreateEmployeePayload,
} from "@/lib/api";

export function toApiCategory(
  value: AddEmployeeFormState["category"],
): ApiEmployeeCategory {
  if (value === "Internal") return "internal";
  if (value === "Candidate") return "candidate";
  return "outsourced";
}

export function toApiArrangement(
  value: AddEmployeeFormState["employmentArrangement"],
): ApiEmploymentArrangement {
  if (value === "Employed by Client Company") return "client";
  if (value === "Contractual Engagement") return "contractual";
  if (value === "Other") return "other";
  return "company";
}

export function toApiEmploymentType(
  value: string,
): ApiEmploymentType | undefined {
  const map: Record<string, ApiEmploymentType> = {
    "Full-time": "full_time",
    "Part-time": "part_time",
    Contract: "contract",
    Temporary: "temporary",
  };
  return map[value];
}

export function toApiGender(value: string): ApiEmployeeGender | undefined {
  if (value === "Male") return "male";
  if (value === "Female") return "female";
  if (value === "Other") return "other";
  if (value === "Prefer not to say") return "prefer_not_to_say";
  return undefined;
}

export function toApiMaritalStatus(
  value: string,
): ApiMaritalStatus | undefined {
  const map: Record<string, ApiMaritalStatus> = {
    Single: "single",
    Married: "married",
    Divorced: "divorced",
    Widowed: "widowed",
    Other: "other",
  };
  return map[value];
}

export function buildCompensationNotes(form: AddEmployeeFormState): string {
  const payload = {
    salaryFrequency: form.salaryFrequency || undefined,
    basicSalary: form.basicSalary || undefined,
    housingAllowance: form.housingAllowance || undefined,
    transportAllowance: form.transportAllowance || undefined,
    otherAllowances: form.otherAllowances || undefined,
    overtimeEligible: form.overtimeEligible || undefined,
    paymentMethod: form.paymentMethod || undefined,
    bankName: form.bankName || undefined,
    accountName: form.accountName || undefined,
    accountNumber: form.accountNumber || undefined,
    pensionApplicable: form.pensionApplicable || undefined,
    taxNotes: form.taxNotes || undefined,
  };
  const hasAny = Object.values(payload).some(Boolean);
  return hasAny ? JSON.stringify(payload) : "";
}

export function buildCreateEmployeePayload(
  form: AddEmployeeFormState,
  mode: "draft" | "complete" | "invite",
): CreateEmployeePayload {
  const onboardingStatus: ApiOnboardingStatus =
    mode === "draft"
      ? "draft"
      : mode === "invite"
        ? "pending_onboarding"
        : form.status === "Pending Onboarding"
          ? "pending_onboarding"
          : "completed";

  const status =
    mode === "draft" || mode === "invite" || form.status === "Pending Onboarding"
      ? ("inactive" as const)
      : form.status === "Inactive"
        ? ("inactive" as const)
        : ("active" as const);

  const isOutsourced = form.category === "Outsourced";
  const compensationNotes = buildCompensationNotes(form);

  return {
    firstName: form.firstName.trim(),
    middleName: form.middleName.trim() || undefined,
    lastName: form.lastName.trim(),
    email: form.email.trim() || undefined,
    phone: form.phone.trim() || undefined,
    alternativePhone: form.alternativePhone.trim() || undefined,
    employeeNumber:
      form.employeeIdMode === "Manually Enter"
        ? form.employeeNumber.trim() || undefined
        : undefined,
    category: toApiCategory(form.category),
    employmentArrangement: toApiArrangement(form.employmentArrangement),
    employmentType: toApiEmploymentType(form.employmentType),
    status,
    onboardingStatus,
    portalAccessEnabled: form.portalAccessEnabled,
    jobTitle: form.jobTitle.trim() || undefined,
    jobDescription: form.jobDescription.trim() || undefined,
    grade: form.grade.trim() || undefined,
    costCentre: form.costCentre.trim() || undefined,
    qualification: form.qualification.trim() || undefined,
    gender: toApiGender(form.gender),
    maritalStatus: toApiMaritalStatus(form.maritalStatus),
    nationality: form.nationality.trim() || undefined,
    country: form.country.trim() || undefined,
    state: form.state.trim() || undefined,
    city: form.city.trim() || undefined,
    address: form.address.trim() || undefined,
    photoUrl: form.photoUrl.trim() || undefined,
    dateOfBirth: form.dateOfBirth || undefined,
    hireDate: form.hireDate || undefined,
    probationEndDate: form.probationEndDate || undefined,
    confirmationDate: form.confirmationDate || undefined,
    employmentEndDate: form.employmentEndDate || undefined,
    emergencyContactName: form.emergencyContactName.trim() || undefined,
    emergencyContactPhone: form.emergencyContactPhone.trim() || undefined,
    emergencyContactRelationship:
      form.emergencyContactRelationship.trim() || undefined,
    emergencyContactAltPhone:
      form.emergencyContactAltPhone.trim() || undefined,
    emergencyContactAddress: form.emergencyContactAddress.trim() || undefined,
    compensationNotes: compensationNotes || undefined,
    notes:
      [form.internalNotes.trim(), form.additionalNotes.trim()]
        .filter(Boolean)
        .join("\n\n") || undefined,
    clientId: isOutsourced && form.clientId ? form.clientId : undefined,
    deploymentStartDate:
      isOutsourced && form.clientId
        ? form.deploymentStartDate || form.hireDate || undefined
        : undefined,
    deploymentExpectedEndDate:
      isOutsourced && form.clientId
        ? form.deploymentExpectedEndDate || undefined
        : undefined,
    departmentId:
      isOutsourced && form.clientDepartmentId
        ? form.clientDepartmentId
        : form.departmentId || undefined,
    locationId:
      isOutsourced && form.clientLocationId
        ? form.clientLocationId
        : form.workLocationId || undefined,
    supervisorContactId:
      isOutsourced && form.supervisorContactId
        ? form.supervisorContactId
        : undefined,
    deploymentJobTitle:
      isOutsourced && form.clientId
        ? form.deploymentJobTitle.trim() || form.jobTitle.trim() || undefined
        : undefined,
    deploymentNotes:
      isOutsourced && form.clientId
        ? form.deploymentNotes.trim() || undefined
        : undefined,
  };
}
