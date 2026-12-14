export const departmentScopeOptions = ["Internal", "Client"] as const;

export const addDepartmentSteps = [
  {
    id: 1,
    title: "Department details",
    description: "Name, code, and scope",
  },
  {
    id: 2,
    title: "Review",
    description: "Confirm and create",
  },
] as const;

export type AddDepartmentFormState = {
  name: string;
  code: string;
  scope: (typeof departmentScopeOptions)[number];
  clientId: string;
  clientName: string;
};

export const initialAddDepartmentForm: AddDepartmentFormState = {
  name: "",
  code: "",
  scope: "Internal",
  clientId: "",
  clientName: "",
};
