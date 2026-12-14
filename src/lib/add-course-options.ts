import type {
  CourseDelivery,
  CourseStatus,
  CourseType,
} from "@/lib/demo-training";

export const addCourseSteps = [
  {
    id: 1,
    title: "Course details",
    description: "Name, type, and description",
  },
  {
    id: 2,
    title: "Delivery & rules",
    description: "Format, duration, and audience",
  },
  {
    id: 3,
    title: "Review",
    description: "Confirm and create",
  },
] as const;

export const courseAudienceOptions = [
  "All employees",
  "Internal only",
  "Client teams",
] as const;

export const courseValidityOptions = [
  "Does not expire",
  "12 months",
  "24 months",
  "36 months",
] as const;

export const courseYesNoOptions = ["Yes", "No"] as const;

export const coursePublishOptions: CourseStatus[] = ["Draft", "Published"];

export type CourseAudience = (typeof courseAudienceOptions)[number];
export type CourseValidity = (typeof courseValidityOptions)[number];

export type AddCourseFormState = {
  title: string;
  code: string;
  type: CourseType | "";
  description: string;
  delivery: CourseDelivery | "";
  durationHours: string;
  mandatory: (typeof courseYesNoOptions)[number];
  issuesCertificate: (typeof courseYesNoOptions)[number];
  passMark: string;
  validity: CourseValidity;
  provider: string;
  audience: CourseAudience;
  clientName: string;
  status: CourseStatus;
};

export const initialAddCourseForm: AddCourseFormState = {
  title: "",
  code: "",
  type: "",
  description: "",
  delivery: "Blended",
  durationHours: "4",
  mandatory: "No",
  issuesCertificate: "Yes",
  passMark: "70",
  validity: "Does not expire",
  provider: "WorkVale Academy",
  audience: "All employees",
  clientName: "",
  status: "Draft",
};
