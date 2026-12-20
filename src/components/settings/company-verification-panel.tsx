"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  NoteBanner,
  SettingsPanelBody,
  SettingsPanelHeader,
} from "@/components/settings/settings-ui";
import {
  deleteVerificationDocument,
  getCompanyVerification,
  openVerificationDocument,
  submitCompanyVerification,
  uploadVerificationDocument,
  type ApiCompanyVerification,
  type ApiVerificationDocument,
  type ApiVerificationDocumentType,
  type ApiVerificationStatus,
} from "@/lib/api";
import { toast } from "@/lib/toast";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

const STATUS_COPY: Record<
  ApiVerificationStatus,
  { label: string; tone: string; description: string }
> = {
  unverified: {
    label: "Not submitted",
    tone: "bg-surface text-muted",
    description:
      "Upload your registration documents and submit them for WorkVale review.",
  },
  pending: {
    label: "Under review",
    tone: "bg-[#fff4e5] text-warning",
    description:
      "WorkVale is reviewing your documents. They are locked until a decision is made.",
  },
  verified: {
    label: "Verified",
    tone: "bg-[#e8f9ea] text-primary",
    description: "Your company has been verified on WorkVale.",
  },
  rejected: {
    label: "Rejected",
    tone: "bg-[#fdecee] text-danger",
    description:
      "Verification was declined. Review the remarks, update your documents, and resubmit.",
  },
  additional_info_required: {
    label: "More information needed",
    tone: "bg-[#eef2ff] text-[#3b5bdb]",
    description:
      "WorkVale needs more information. Review the remarks, add documents, and resubmit.",
  },
};

const DOCUMENT_STATUS_TONE: Record<ApiVerificationDocument["status"], string> = {
  pending: "bg-surface text-muted",
  accepted: "bg-[#e8f9ea] text-primary",
  rejected: "bg-[#fdecee] text-danger",
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function CompanyVerificationPanel() {
  const [data, setData] = useState<ApiCompanyVerification | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [documentType, setDocumentType] = useState<ApiVerificationDocumentType>(
    "certificate_of_incorporation",
  );
  const [busy, setBusy] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(
    () =>
      getCompanyVerification()
        .then((result) => {
          setData(result);
          setError(null);
        })
        .catch((err: unknown) => {
          setError(
            err instanceof Error ? err.message : "Unable to load verification.",
          );
        }),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function onFileSelected(file: File | undefined) {
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.error("File too large", "Documents must be 10MB or smaller.");
      return;
    }
    setBusy("upload");
    try {
      await uploadVerificationDocument(documentType, file);
      toast.success("Document uploaded", file.name);
      await load();
    } catch (err) {
      toast.error(
        "Upload failed",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function onDelete(document: ApiVerificationDocument) {
    setBusy(document.id);
    try {
      await deleteVerificationDocument(document.id);
      toast.success("Document removed", document.fileName);
      await load();
    } catch (err) {
      toast.error(
        "Could not remove document",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function onOpen(document: ApiVerificationDocument) {
    setBusy(document.id);
    try {
      await openVerificationDocument(document.id);
    } catch (err) {
      toast.error(
        "Could not open document",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function onSubmit() {
    setBusy("submit");
    try {
      const result = await submitCompanyVerification();
      setData(result);
      toast.success(
        "Submitted for review",
        "WorkVale will review your documents and get back to you.",
      );
    } catch (err) {
      toast.error(
        "Could not submit",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  const status = data ? STATUS_COPY[data.status] : null;
  const missingRequired = data
    ? data.requiredTypes.filter(
        (type) =>
          !data.documents.some(
            (doc) => doc.documentType === type && doc.status !== "rejected",
          ),
      )
    : [];
  const labelFor = (type: ApiVerificationDocumentType) =>
    data?.documentTypes.find((entry) => entry.value === type)?.label ?? type;

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Company Verification"
        description="Submit your business registration documents so WorkVale can verify your company."
      />
      <SettingsPanelBody>
        {error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : !data || !status ? (
          <p className="text-sm text-muted">Loading verification…</p>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border px-4 py-4">
              <div>
                <p className="text-sm font-semibold text-navy">
                  Verification status
                </p>
                <p className="mt-1 text-sm text-muted">{status.description}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.tone}`}
              >
                {status.label}
              </span>
            </div>

            {data.notes &&
            (data.status === "rejected" ||
              data.status === "additional_info_required") ? (
              <div className="rounded-xl border border-danger/20 bg-[#fdecee] px-4 py-3 text-sm text-navy">
                <span className="font-semibold">Remarks from WorkVale: </span>
                {data.notes}
              </div>
            ) : null}

            {data.editable ? (
              <div className="rounded-xl border border-dashed border-border px-4 py-4">
                <p className="text-sm font-semibold text-navy">Add a document</p>
                <p className="mt-1 text-xs text-muted">
                  PDF, PNG, or JPEG up to 10MB.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    value={documentType}
                    onChange={(event) =>
                      setDocumentType(
                        event.target.value as ApiVerificationDocumentType,
                      )
                    }
                    className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-navy outline-none focus:border-primary"
                  >
                    {data.documentTypes.map((entry) => (
                      <option key={entry.value} value={entry.value}>
                        {entry.label}
                        {data.requiredTypes.includes(entry.value)
                          ? " (required)"
                          : ""}
                      </option>
                    ))}
                  </select>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,image/png,image/jpeg"
                    className="hidden"
                    onChange={(event) =>
                      void onFileSelected(event.target.files?.[0])
                    }
                  />
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                  >
                    {busy === "upload" ? "Uploading…" : "Choose file"}
                  </button>
                </div>
              </div>
            ) : null}

            <div>
              <p className="text-sm font-semibold text-navy">
                Uploaded documents
              </p>
              {data.documents.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted">
                  No documents uploaded yet.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {data.documents.map((document) => (
                    <li
                      key={document.id}
                      className="flex flex-col gap-3 rounded-xl border border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy">
                          {document.documentLabel}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {document.fileName} · {formatBytes(document.fileSize)}
                        </p>
                        {document.status === "rejected" && document.reviewNote ? (
                          <p className="mt-1 text-xs text-danger">
                            {document.reviewNote}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${DOCUMENT_STATUS_TONE[document.status]}`}
                        >
                          {document.status}
                        </span>
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => void onOpen(document)}
                          className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-60"
                        >
                          View
                        </button>
                        {data.editable && document.status !== "accepted" ? (
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => void onDelete(document)}
                            className="rounded-lg border border-danger/30 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-[#fdecee] disabled:opacity-60"
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {data.editable ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                {missingRequired.length ? (
                  <NoteBanner>
                    Required before submitting:{" "}
                    {missingRequired.map(labelFor).join(", ")}
                  </NoteBanner>
                ) : (
                  <p className="text-sm text-muted">
                    Ready to submit. Documents lock while WorkVale reviews them.
                  </p>
                )}
                <button
                  type="button"
                  disabled={busy !== null || missingRequired.length > 0}
                  onClick={() => void onSubmit()}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                >
                  {busy === "submit"
                    ? "Submitting…"
                    : data.status === "unverified"
                      ? "Submit for verification"
                      : "Resubmit for verification"}
                </button>
              </div>
            ) : null}
          </>
        )}
      </SettingsPanelBody>
    </section>
  );
}
