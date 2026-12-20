import {
  signCloudinaryUpload,
  type CloudinaryUploadPurpose,
} from "@/lib/api";

export type CloudinaryUploadResult = {
  url: string;
  publicId: string;
  bytes: number;
  format?: string;
  width?: number;
  height?: number;
};

const LOGO_MAX_BYTES = 5 * 1024 * 1024;
const LOGO_MIME = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);

export function assertCompanyLogoFile(file: File) {
  if (!LOGO_MIME.has(file.type.toLowerCase())) {
    throw new Error("Use a PNG, JPEG, or WebP image for the company logo.");
  }
  if (file.size > LOGO_MAX_BYTES) {
    throw new Error("Logo must be 5MB or smaller.");
  }
}

export async function uploadToCloudinary(
  file: File,
  purpose: CloudinaryUploadPurpose,
): Promise<CloudinaryUploadResult> {
  const signed = await signCloudinaryUpload(
    purpose,
    purpose === "video"
      ? "video"
      : purpose === "document"
        ? "raw"
        : "image",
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

  const response = await fetch(endpoint, {
    method: "POST",
    body: form,
  });

  const data = (await response.json().catch(() => null)) as {
    secure_url?: string;
    public_id?: string;
    bytes?: number;
    format?: string;
    width?: number;
    height?: number;
    error?: { message?: string };
  } | null;

  if (!response.ok || !data?.secure_url || !data.public_id) {
    throw new Error(
      data?.error?.message || "Cloudinary rejected the upload. Try again.",
    );
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
    bytes: data.bytes ?? file.size,
    format: data.format,
    width: data.width,
    height: data.height,
  };
}

export async function uploadCompanyLogo(file: File) {
  assertCompanyLogoFile(file);
  return uploadToCloudinary(file, "company_logo");
}

const SIGNATURE_MAX_BYTES = 2 * 1024 * 1024;
const SIGNATURE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

export function assertSignatureFile(file: File) {
  if (!SIGNATURE_MIME.has(file.type.toLowerCase())) {
    throw new Error("Use a PNG, JPEG, or WebP image for your signature.");
  }
  if (file.size > SIGNATURE_MAX_BYTES) {
    throw new Error("Signature image must be 2MB or smaller.");
  }
}

export async function uploadUserSignature(file: File) {
  assertSignatureFile(file);
  return uploadToCloudinary(file, "image");
}

export function assertAvatarFile(file: File) {
  if (!SIGNATURE_MIME.has(file.type.toLowerCase())) {
    throw new Error("Use a PNG, JPEG, or WebP image for your profile picture.");
  }
  if (file.size > SIGNATURE_MAX_BYTES) {
    throw new Error("Profile picture must be 2MB or smaller.");
  }
}

export async function uploadUserAvatar(file: File) {
  assertAvatarFile(file);
  return uploadToCloudinary(file, "image");
}

const CHAT_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export async function uploadChatAttachment(file: File) {
  if (file.size > CHAT_ATTACHMENT_MAX_BYTES) {
    throw new Error("Attachments must be 10MB or smaller.");
  }
  const isImage = file.type.toLowerCase().startsWith("image/");
  const uploaded = await uploadToCloudinary(
    file,
    isImage ? "image" : "document",
  );
  return {
    url: uploaded.url,
    name: file.name,
    mimeType: file.type || "application/octet-stream",
    bytes: uploaded.bytes,
  };
}
