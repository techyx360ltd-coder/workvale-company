import { apiFetch } from "./client";

export type CloudinaryUploadPurpose =
  | "company_logo"
  | "image"
  | "video"
  | "document";

export type CloudinarySignedUpload = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType: "image" | "video" | "raw" | "auto";
};

export async function signCloudinaryUpload(
  purpose: CloudinaryUploadPurpose,
  resourceType?: "image" | "video" | "raw" | "auto",
) {
  return apiFetch<CloudinarySignedUpload>(
    "/files/cloudinary/sign",
    {
      method: "POST",
      body: JSON.stringify({
        purpose,
        ...(resourceType ? { resourceType } : {}),
      }),
    },
    "Unable to prepare media upload.",
  );
}
