import { apiFetch, readErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody } from "./client";

export type ApiVerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected"
  | "additional_info_required";

export type ApiVerificationDocumentType =
  | "certificate_of_incorporation"
  | "proof_of_address"
  | "tax_identification"
  | "director_id"
  | "other";

export type ApiVerificationDocument = {
  id: string;
  documentType: ApiVerificationDocumentType;
  documentLabel: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  status: "pending" | "accepted" | "rejected";
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

export type ApiCompanyVerification = {
  status: ApiVerificationStatus;
  notes: string | null;
  editable: boolean;
  requiredTypes: ApiVerificationDocumentType[];
  documentTypes: { value: ApiVerificationDocumentType; label: string }[];
  documents: ApiVerificationDocument[];
};

export async function getCompanyVerification() {
  return apiFetch<ApiCompanyVerification>(
    "/company-verification",
    { method: "GET" },
    "Unable to load verification details.",
  );
}

export async function uploadVerificationDocument(
  documentType: ApiVerificationDocumentType,
  file: File,
) {
  const form = new FormData();
  form.append("documentType", documentType);
  form.append("file", file);
  return apiFetch<ApiVerificationDocument>(
    "/company-verification/documents",
    { method: "POST", body: form },
    "Unable to upload document.",
  );
}

export async function deleteVerificationDocument(documentId: string) {
  return apiFetch<{ deleted: boolean }>(
    `/company-verification/documents/${documentId}`,
    { method: "DELETE" },
    "Unable to remove document.",
  );
}

export async function submitCompanyVerification() {
  return apiFetch<ApiCompanyVerification>(
    "/company-verification/submit",
    { method: "POST" },
    "Unable to submit for verification.",
  );
}

export async function openVerificationDocument(documentId: string) {
  const response = await sessionFetch(
    `/company-verification/documents/${documentId}/file`,
    { method: "GET" },
  );
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to open document."));
  }
  const url = URL.createObjectURL(await response.blob());
  window.open(url, "_blank", "noopener");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
