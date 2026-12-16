"use client";

import { useEffect, useMemo, useState } from "react";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  confirmDataImportJob,
  createDataImportPreview,
  getDataImportOptions,
  listDataImportJobs,
  suggestDataImportMapping,
  type ApiDataImportJob,
  type ApiDataImportOptions,
  type ApiDataImportTarget,
} from "@/lib/api";
import { parseCsvFile } from "@/lib/csv-parse";
import { toast } from "@/lib/toast";

type Step = "type" | "upload" | "match" | "preview" | "done" | "history";

export function CsvImportWizard({
  integrationId,
  onClose,
}: {
  integrationId?: string;
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>("type");
  const [options, setOptions] = useState<ApiDataImportOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [targetId, setTargetId] = useState("");
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, string | null>>({});
  const [preview, setPreview] = useState<ApiDataImportJob | null>(null);
  const [result, setResult] = useState<ApiDataImportJob | null>(null);
  const [history, setHistory] = useState<ApiDataImportJob[]>([]);

  const target: ApiDataImportTarget | null = useMemo(
    () => options?.targets.find((item) => item.id === targetId) ?? null,
    [options, targetId],
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const next = await getDataImportOptions();
        if (cancelled) return;
        setOptions(next);
        if (next.targets[0]) setTargetId(next.targets[0].id);
      } catch (error) {
        if (cancelled) return;
        toast.error(
          "Unable to open import",
          error instanceof Error ? error.message : "Please try again.",
        );
        onClose();
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [onClose]);

  async function loadHistory() {
    setBusy(true);
    try {
      setHistory(await listDataImportJobs());
      setStep("history");
    } catch (error) {
      toast.error(
        "Unable to load history",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onFileSelected(file: File | null) {
    if (!file) return;
    setBusy(true);
    try {
      const parsed = await parseCsvFile(file);
      setFileName(file.name);
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      const suggested = await suggestDataImportMapping({
        target: targetId,
        headers: parsed.headers,
      });
      setMapping(suggested.columnMapping);
      setStep("match");
    } catch (error) {
      toast.error(
        "Could not read file",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function runPreview() {
    if (!target) return;
    const missing = target.fields.filter(
      (field) => field.required && !mapping[field.key],
    );
    if (missing.length) {
      toast.error(
        "Match required columns",
        missing.map((field) => field.label).join(", "),
      );
      return;
    }
    setBusy(true);
    try {
      const job = await createDataImportPreview({
        target: targetId,
        integrationId,
        fileName,
        headers,
        rows,
        columnMapping: mapping,
      });
      setPreview(job);
      setStep("preview");
    } catch (error) {
      toast.error(
        "Preview failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function runImport() {
    if (!preview) return;
    setBusy(true);
    try {
      const job = await confirmDataImportJob(preview.id);
      setResult(job);
      setStep("done");
      toast.success(
        "Import finished",
        `${job.successCount} saved${job.errorCount ? ` · ${job.errorCount} issues` : ""}`,
      );
    } catch (error) {
      toast.error(
        "Import failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  const stepLabel =
    step === "type"
      ? "Step 1 of 4 · What to import"
      : step === "upload"
        ? "Step 2 of 4 · Upload spreadsheet"
        : step === "match"
          ? "Step 3 of 4 · Match columns"
          : step === "preview"
            ? "Step 4 of 4 · Preview"
            : step === "done"
              ? "Import complete"
              : "Import history";

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <button
        type="button"
        aria-label="Close import"
        className="absolute inset-0 bg-navy/40 animate-drawer-backdrop-in"
        onClick={onClose}
      />
      <aside className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-[-12px_0_40px_rgba(5,28,61,0.12)] animate-drawer-in-right">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-navy">Excel / CSV import</h2>
            <p className="mt-0.5 text-sm text-muted">{stepLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted hover:bg-surface hover:text-navy"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden>
              <path
                d="M5 5l10 10M15 5 5 15"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {loading ? (
            <p className="text-sm text-muted">Loading import options…</p>
          ) : !options?.available ? (
            <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
              {options?.reason ||
                "Spreadsheet import is not available for this workspace."}
            </div>
          ) : step === "type" ? (
            <div className="space-y-3">
              <p className="text-sm text-muted">
                Choose what this spreadsheet is for. Your admin controls which
                options appear here.
              </p>
              {options.targets.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTargetId(item.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    targetId === item.id
                      ? "border-primary bg-primary-soft/35"
                      : "border-border hover:bg-surface/60"
                  }`}
                >
                  <p className="font-semibold text-navy">{item.label}</p>
                  <p className="mt-1 text-sm text-muted">{item.description}</p>
                </button>
              ))}
            </div>
          ) : step === "upload" ? (
            <div className="space-y-4">
              <p className="text-sm text-muted">
                Upload a CSV file. If you use Excel, save as CSV first.
              </p>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-10 text-center hover:bg-surface">
                <span className="text-sm font-semibold text-navy">
                  Choose CSV file
                </span>
                <span className="mt-1 text-xs text-muted">Max 5 MB</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  disabled={busy}
                  onChange={(event) =>
                    void onFileSelected(event.target.files?.[0] ?? null)
                  }
                />
              </label>
              {fileName ? (
                <p className="text-sm text-muted">Selected: {fileName}</p>
              ) : null}
            </div>
          ) : step === "match" && target ? (
            <div className="space-y-4">
              <p className="text-sm text-muted">
                Match your spreadsheet columns to WorkVale fields. We guessed
                where we could.
              </p>
              <div className="space-y-3">
                {target.fields.map((field) => (
                  <CustomSelect
                    key={field.key}
                    label={`${field.label}${field.required ? " *" : ""}`}
                    value={mapping[field.key] ?? ""}
                    onChange={(value) =>
                      setMapping((prev) => ({
                        ...prev,
                        [field.key]: value || null,
                      }))
                    }
                    options={[
                      { value: "", label: "Skip this field" },
                      ...headers.map((header) => ({
                        value: header,
                        label: header,
                      })),
                    ]}
                  />
                ))}
              </div>
              <p className="text-xs text-muted">
                {rows.length.toLocaleString()} rows in {fileName}
              </p>
            </div>
          ) : step === "preview" && preview ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <InfoTile
                  label="Ready to import"
                  value={String(preview.preview?.readyCount ?? 0)}
                />
                <InfoTile
                  label="Issues found"
                  value={String(preview.preview?.issueCount ?? 0)}
                />
              </div>
              {preview.preview?.sample?.length ? (
                <div>
                  <p className="mb-2 text-sm font-semibold text-navy">
                    Sample rows
                  </p>
                  <ul className="space-y-2">
                    {preview.preview.sample.slice(0, 5).map((row) => (
                      <li
                        key={row.rowNumber}
                        className="rounded-xl border border-border bg-surface/50 px-3 py-2 text-sm text-navy"
                      >
                        Row {row.rowNumber}:{" "}
                        {[row.firstName, row.lastName, row.email]
                          .filter(Boolean)
                          .join(" · ")}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {preview.preview?.issues?.length ? (
                <div>
                  <p className="mb-2 text-sm font-semibold text-navy">
                    Fix these if you can
                  </p>
                  <ul className="space-y-2">
                    {preview.preview.issues.slice(0, 8).map((issue) => (
                      <li
                        key={`${issue.rowNumber}-${issue.message}`}
                        className="rounded-xl border border-[#ffd9a8] bg-[#fff4e5] px-3 py-2 text-sm text-warning"
                      >
                        Row {issue.rowNumber}: {issue.message}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : step === "done" && result ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-surface/50 px-4 py-3 text-sm text-navy">
                Saved <strong>{result.successCount}</strong> rows
                {result.errorCount
                  ? ` · ${result.errorCount} could not be saved`
                  : ""}
                .
              </div>
              {result.errors?.length ? (
                <ul className="space-y-2">
                  {result.errors.slice(0, 10).map((issue) => (
                    <li
                      key={`${issue.rowNumber}-${issue.message}`}
                      className="rounded-xl border border-border px-3 py-2 text-sm text-muted"
                    >
                      Row {issue.rowNumber}: {issue.message}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : step === "history" ? (
            <div className="space-y-3">
              {history.length === 0 ? (
                <p className="text-sm text-muted">No imports yet.</p>
              ) : (
                history.map((job) => (
                  <div
                    key={job.id}
                    className="rounded-xl border border-border px-4 py-3"
                  >
                    <p className="font-semibold text-navy">{job.targetLabel}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {job.fileName} · {job.status.replaceAll("_", " ")} ·{" "}
                      {new Date(job.createdAt).toLocaleString()}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {job.successCount} saved · {job.errorCount} issues
                    </p>
                  </div>
                ))
              )}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4">
          {step === "type" ? (
            <>
              <button
                type="button"
                disabled={busy || !targetId || !options?.available}
                onClick={() => setStep("upload")}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                Continue
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void loadHistory()}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
              >
                View history
              </button>
            </>
          ) : null}
          {step === "upload" ? (
            <button
              type="button"
              onClick={() => setStep("type")}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Back
            </button>
          ) : null}
          {step === "match" ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runPreview()}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                Preview
              </button>
              <button
                type="button"
                onClick={() => setStep("upload")}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
              >
                Back
              </button>
            </>
          ) : null}
          {step === "preview" ? (
            <>
              <button
                type="button"
                disabled={busy || (preview?.preview?.readyCount ?? 0) < 1}
                onClick={() => void runImport()}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                Import now
              </button>
              <button
                type="button"
                onClick={() => setStep("match")}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
              >
                Back
              </button>
            </>
          ) : null}
          {step === "done" || step === "history" ? (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Done
            </button>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface/60 px-4 py-3">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-navy">{value}</p>
    </div>
  );
}
