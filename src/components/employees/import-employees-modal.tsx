"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { CustomSelect } from "@/components/ui/custom-select";
import { createEmployee } from "@/lib/api";
import { parseEmployeeImportFile } from "@/lib/employee-import";
import { toast } from "@/lib/toast";

type ImportCategory = "internal" | "outsourced" | "candidate";

const ACCEPTED_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "text/csv",
];

const ACCEPTED_EXTENSIONS = [".xlsx", ".xls", ".csv"];

const CATEGORY_OPTIONS: { value: ImportCategory; label: string }[] = [
  { value: "internal", label: "Internal employees" },
  { value: "outsourced", label: "Outsourced employees" },
  { value: "candidate", label: "Candidates" },
];

const CATEGORY_COPY: Record<
  ImportCategory,
  { title: string; description: string; fieldsHint: string }
> = {
  internal: {
    title: "Internal",
    description:
      "Company staff who work for your organisation, not deployed to a client.",
    fieldsHint:
      "Includes department, work location, job title, hire date, and status.",
  },
  outsourced: {
    title: "Outsourced",
    description:
      "Workforce you place with client organisations under a contract.",
    fieldsHint:
      "Includes organisation outsourced to, client department, client location, and job title.",
  },
  candidate: {
    title: "Candidate",
    description:
      "People in your pipeline who are not yet active employees.",
    fieldsHint:
      "Includes intended role, source, notes, and contact details.",
  },
};

const SAMPLE_TEMPLATES: Record<
  ImportCategory,
  { headers: string[]; rows: string[][]; filename: string }
> = {
  internal: {
    filename: "workvale-internal-employee-import-sample.csv",
    headers: [
      "employeeNumber",
      "firstName",
      "lastName",
      "email",
      "phone",
      "status",
      "jobTitle",
      "department",
      "workLocation",
      "hireDate",
    ],
    rows: [
      [
        "EMP-10001",
        "Adebayo",
        "Oladimeji",
        "adebayo.oladimeji@example.com",
        "+2348011112233",
        "active",
        "Operations Manager",
        "Operations",
        "Lagos HQ",
        "2024-03-03",
      ],
      [
        "EMP-10002",
        "Fatima",
        "Abdullahi",
        "fatima.abdullahi@example.com",
        "+2348052223344",
        "active",
        "HR Coordinator",
        "People Operations",
        "Abuja Office",
        "2026-01-08",
      ],
    ],
  },
  outsourced: {
    filename: "workvale-outsourced-employee-import-sample.csv",
    headers: [
      "employeeNumber",
      "firstName",
      "lastName",
      "email",
      "phone",
      "status",
      "jobTitle",
      "organizationOutsourcedTo",
      "clientDepartment",
      "clientLocation",
      "hireDate",
    ],
    rows: [
      [
        "EMP-20001",
        "Chiamaka",
        "Eze",
        "chiamaka.eze@example.com",
        "+2348024445566",
        "active",
        "Customer Service Officer",
        "Summit Retail Group",
        "Customer Experience",
        "Ikeja Branch",
        "2025-06-14",
      ],
      [
        "EMP-20002",
        "Michael",
        "Ibrahim",
        "michael.ibrahim@example.com",
        "+2348037778899",
        "active",
        "Security Officer",
        "BrightPath Facilities",
        "Security",
        "Victoria Island Site",
        "2025-01-21",
      ],
    ],
  },
  candidate: {
    filename: "workvale-candidate-import-sample.csv",
    headers: [
      "firstName",
      "lastName",
      "email",
      "phone",
      "intendedRole",
      "source",
      "notes",
    ],
    rows: [
      [
        "Blessing",
        "Okonkwo",
        "blessing.okonkwo@example.com",
        "+2348119984400",
        "Security Officer",
        "Referral",
        "Awaiting document verification",
      ],
      [
        "Kelvin",
        "Ojo",
        "kelvin.ojo@example.com",
        "+2348126672211",
        "Driver",
        "Job board",
        "Available for Lagos deployment",
      ],
    ],
  },
};

function isAcceptedFile(file: File) {
  const lower = file.name.toLowerCase();
  const hasExtension = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const hasMime = ACCEPTED_TYPES.includes(file.type) || file.type === "";
  return hasExtension && hasMime;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function downloadSampleTemplate(category: ImportCategory) {
  const template = SAMPLE_TEMPLATES[category];
  const escapeCell = (value: string) => {
    if (/[",\n]/.test(value)) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const lines = [
    template.headers.join(","),
    ...template.rows.map((row) => row.map(escapeCell).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = template.filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

type ImportEmployeesModalProps = {
  open: boolean;
  onClose: () => void;
  onImported?: () => Promise<void> | void;
};

export function ImportEmployeesModal({
  open,
  onClose,
  onImported,
}: ImportEmployeesModalProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState<ImportCategory | "">("");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setCategory("");
      setFile(null);
      setDragOver(false);
      setSubmitting(false);
      setError(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, submitting]);

  if (!open) return null;

  const selectedCopy = category ? CATEGORY_COPY[category] : null;

  function clearSelectedFile() {
    setFile(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function onCategoryChange(value: string) {
    setCategory(value as ImportCategory | "");
    clearSelectedFile();
    setError(null);
  }

  function assignFile(next: File | null) {
    if (!category) {
      setError("Select an employment category before uploading a file.");
      return;
    }
    if (!next) {
      setFile(null);
      setError(null);
      return;
    }
    if (!isAcceptedFile(next)) {
      setFile(null);
      setError("Upload an Excel (.xlsx, .xls) or CSV file.");
      return;
    }
    if (next.size > 5 * 1024 * 1024) {
      setFile(null);
      setError("File must be 5 MB or smaller.");
      return;
    }
    setFile(next);
    setError(null);
  }

  function onPickChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0] ?? null;
    assignFile(next);
  }

  function handleFileDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragOver(false);
    const next = event.dataTransfer.files?.[0] ?? null;
    assignFile(next);
  }

  function onDownloadSample() {
    if (!category) {
      setError("Select an employment category to download the matching sample.");
      return;
    }
    downloadSampleTemplate(category);
    toast.success(
      "Sample downloaded",
      `${CATEGORY_COPY[category].title} template ready. Fill your rows in Excel, then upload it here.`,
    );
  }

  async function onImport() {
    if (!category) {
      setError("Select an employment category before importing.");
      return;
    }
    if (!file) {
      setError("Select an Excel or CSV file to continue.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const parsed = await parseEmployeeImportFile(file, category);
      if (parsed.errors.length > 0 && parsed.rows.length === 0) {
        setError(parsed.errors.slice(0, 4).join(" "));
        return;
      }

      let created = 0;
      const failures: string[] = [];
      for (const row of parsed.rows) {
        try {
          await createEmployee({
            employeeNumber: row.employeeNumber,
            firstName: row.firstName,
            lastName: row.lastName,
            email: row.email,
            phone: row.phone,
            category: row.category,
            status: row.status,
            jobTitle: row.jobTitle,
            hireDate: row.hireDate,
            notes: row.notes,
          });
          created += 1;
        } catch (err) {
          failures.push(
            `Row ${row.rowNumber}: ${
              err instanceof Error ? err.message : "Unable to create"
            }`,
          );
        }
      }

      if (created === 0) {
        setError(
          failures[0] ??
            parsed.errors[0] ??
            "No employees were imported from this file.",
        );
        return;
      }

      await onImported?.();
      toast.success(
        `Imported ${created} employee${created === 1 ? "" : "s"}`,
        failures.length > 0
          ? `${failures.length} row${failures.length === 1 ? "" : "s"} failed. ${failures[0]}`
          : `${CATEGORY_COPY[category].title} roster updated from ${file.name}.`,
      );
      if (parsed.errors.length > 0) {
        toast.info(
          "Some rows skipped",
          parsed.errors.slice(0, 2).join(" "),
        );
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to import employees.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-navy/40 animate-fade-in"
        aria-label="Close import modal"
        onClick={() => {
          if (!submitting) onClose();
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-employees-title"
        className="relative w-full max-w-lg rounded-2xl border border-border bg-white p-6 shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3
              id="import-employees-title"
              className="text-lg font-semibold text-navy"
            >
              Import employees
            </h3>
            <p className="mt-1.5 text-sm text-muted">
              Choose the employment category first, then upload a matching
              spreadsheet.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!submitting) onClose();
            }}
            className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy"
            aria-label="Close"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="mt-5">
          <CustomSelect
            label="Employment category"
            value={category}
            onChange={onCategoryChange}
            placeholder="Select category"
            options={CATEGORY_OPTIONS}
            placement="bottom"
          />
          {selectedCopy ? (
            <p className="mt-2 text-xs text-muted">{selectedCopy.description}</p>
          ) : (
            <p className="mt-2 text-xs text-muted">
              Import one category at a time so each sheet only asks for the
              fields that apply.
            </p>
          )}
        </div>

        <div className="mt-5 rounded-xl border border-border bg-surface/70 px-4 py-3">
          <p className="text-sm text-navy">
            Need the correct columns?{" "}
            <button
              type="button"
              onClick={onDownloadSample}
              className="font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!category}
            >
              Download sample data
            </button>
          </p>
          <p className="mt-1 text-xs text-muted">
            {selectedCopy
              ? selectedCopy.fieldsHint
              : "Select a category to unlock the matching sample template."}
          </p>
        </div>

        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
          className="sr-only"
          disabled={!category || submitting}
          onChange={onPickChange}
        />

        <label
          htmlFor={category ? inputId : undefined}
          onDragEnter={(event) => {
            if (!category) return;
            event.preventDefault();
            setDragOver(true);
          }}
          onDragOver={(event) => {
            if (!category) return;
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setDragOver(false);
          }}
          onDrop={(event) => {
            if (!category) {
              event.preventDefault();
              setError("Select an employment category before uploading a file.");
              return;
            }
            handleFileDrop(event);
          }}
          className={`mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-8 text-center transition ${
            !category
              ? "cursor-not-allowed border-border bg-surface/40 opacity-70"
              : dragOver
                ? "cursor-pointer border-primary bg-primary-soft"
                : "cursor-pointer border-border bg-white hover:border-primary/50 hover:bg-surface/50"
          }`}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface text-navy">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
              <path
                d="M12 16V4m0 0 4 4m-4-4-4 4M4 16.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1.5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="mt-3 text-sm font-semibold text-navy">
            {!category
              ? "Select a category first"
              : file
                ? "Replace file"
                : "Select Excel file"}
          </span>
          <span className="mt-1 text-xs text-muted">
            Drag and drop, or click to browse · CSV preferred · max 5 MB
          </span>
        </label>

        {file ? (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy">
                {file.name}
              </p>
              <p className="text-xs text-muted">
                {formatFileSize(file.size)}
                {category ? ` · ${CATEGORY_COPY[category].title}` : ""}
              </p>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                clearSelectedFile();
                setError(null);
              }}
              className="shrink-0 text-sm font-semibold text-muted hover:text-navy disabled:opacity-60"
            >
              Remove
            </button>
          </div>
        ) : null}

        {error ? (
          <p className="mt-3 text-sm font-medium text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting || !file || !category}
            onClick={() => void onImport()}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {submitting ? "Importing…" : "Import employees"}
          </button>
        </div>
      </div>
    </div>
  );
}
