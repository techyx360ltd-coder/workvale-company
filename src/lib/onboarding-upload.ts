import {
  signEmployeeOnboardingUpload,
  type CloudinarySignedUpload,
} from "@/lib/api";

export async function uploadOnboardingFile(
  token: string,
  file: File,
  purpose: "image" | "document",
) {
  const signed: CloudinarySignedUpload = await signEmployeeOnboardingUpload(
    token,
    purpose,
  );
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("signature", signed.signature);
  form.append("folder", signed.folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    signed.cloudName,
  )}/${encodeURIComponent(signed.resourceType)}/upload`;

  const response = await fetch(endpoint, { method: "POST", body: form });
  const data = (await response.json().catch(() => null)) as {
    secure_url?: string;
    bytes?: number;
    error?: { message?: string };
  } | null;

  if (!response.ok || !data?.secure_url) {
    throw new Error(
      data?.error?.message || "Upload failed. Please try again.",
    );
  }

  return {
    url: data.secure_url,
    bytes: data.bytes ?? file.size,
  };
}
