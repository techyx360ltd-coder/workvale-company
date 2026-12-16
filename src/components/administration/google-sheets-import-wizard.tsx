"use client";

import { useEffect, useMemo, useState } from "react";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  confirmDataImportJob,
  createDataImportPreview,
  disconnectGoogleSheets,
  getDataImportOptions,
  getGoogleSheetsAuthUrl,
  getGoogleSheetsStatus,
  listGoogleSheetTabs,
  listGoogleSpreadsheets,
  readGoogleSheetTab,
  suggestDataImportMapping,
  type ApiDataImportJob,
  type ApiDataImportOptions,
  type ApiDataImportTarget,
  type ApiGoogleSheetTab,
  type ApiGoogleSheetsStatus,
  type ApiGoogleSpreadsheet,
} from "@/lib/api";
import { toast } from "@/lib/toast";

const CONNECTOR_SLUG = "google-sheets";

type Step =
  | "connect"
  | "sheet"
  | "type"
  | "match"
  | "preview"
  | "done";

export function GoogleSheetsImportWizard({
  integrationId,
  onClose,
}: {
  integrationId?: string;
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>("connect");
  const [status, setStatus] = useState<ApiGoogleSheetsStatus | null>(null);
  const [options, setOptions] = useState<ApiDataImportOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [spreadsheets, setSpreadsheets] = useState<ApiGoogleSpreadsheet[]>([]);
  const [tabs, setTabs] = useState<ApiGoogleSheetTab[]>([]);
  const [spreadsheetId, setSpreadsheetId] = useState("");
  const [sheetTitle, setSheetTitle] = useState("");
  const [targetId, setTargetId] = useState("");
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, string | null>>({});
  const [preview, setPreview] = useState<ApiDataImportJob | null>(null);
  const [result, setResult] = useState<ApiDataImportJob | null>(null);

  const target: ApiDataImportTarget | null = useMemo(
    () => options?.targets.find((item) => item.id === targetId) ?? null,
    [options, targetId],
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [nextStatus, nextOptions] = await Promise.all([
          getGoogleSheetsStatus(),
          getDataImportOptions(CONNECTOR_SLUG),
        ]);
        if (cancelled) return;
        setStatus(nextStatus);
        setOptions(nextOptions);
        if (nextOptions.targets[0]) setTargetId(nextOptions.targets[0].id);
        if (nextStatus.connected) {
          setStep("sheet");
          try {
            const files = await listGoogleSpreadsheets();
            if (!cancelled) setSpreadsheets(files);
          } catch {
            /* stay on sheet step; user can retry */
          }
        } else {
          setStep("connect");
        }
      } catch (error) {
        if (cancelled) return;
        toast.error(
          "Unable to open Google Sheets",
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

  async function startGoogleConnect() {
    setBusy(true);
    try {
      const { url } = await getGoogleSheetsAuthUrl();
      window.location.assign(url);
    } catch (error) {
      toast.error(
        "Unable to connect Google",
        error instanceof Error ? error.message : "Please try again.",
      );
      setBusy(false);
    }
  }

  async function onDisconnect() {
    setBusy(true);
    try {
      await disconnectGoogleSheets();
      setStatus((prev) =>
        prev
          ? { ...prev, connected: false, email: null }
          : prev,
      );
      setSpreadsheets([]);
      setTabs([]);
      setSpreadsheetId("");
      setSheetTitle("");
      setStep("connect");
      toast.success("Google disconnected", "You can connect again anytime.");
    } catch (error) {
      toast.error(
        "Disconnect failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onPickSpreadsheet(id: string) {
    setSpreadsheetId(id);
    setSheetTitle("");
    setTabs([]);
    if (!id) return;
    setBusy(true);
    try {
      setTabs(await listGoogleSheetTabs(id));
    } catch (error) {
      toast.error(
        "Unable to load tabs",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function loadSheetRows() {
    if (!spreadsheetId || !sheetTitle) return;
    setBusy(true);
    try {
      const data = await readGoogleSheetTab(spreadsheetId, sheetTitle);
      setFileName(data.fileName);
      setHeaders(data.headers);
      setRows(data.rows);
      setStep("type");
    } catch (error) {
      toast.error(
        "Could not read sheet",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function goToMatch() {
    if (!targetId || !headers.length) return;
    setBusy(true);
    try {
      const suggested = await suggestDataImportMapping({
        target: targetId,
        headers,
        connectorSlug: CONNECTOR_SLUG,
      });
      setMapping(suggested.columnMapping);
      setStep("match");
    } catch (error) {
      toast.error(
        "Unable to suggest matches",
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
    step === "connect"
      ? "Step 1 · Connect Google"
      : step === "sheet"
        ? "Step 2 · Choose spreadsheet"
        : step === "type"
          ? "Step 3 · What to import"
          : step === "match"
            ? "Step 4 · Match columns"
            : step === "preview"
              ? "Step 5 · Preview"
              : "Import complete";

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
            <h2 className="text-lg font-semibold text-navy">
              Google Sheets import
            </h2>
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
            <p className="text-sm text-muted">Loading Google Sheets…</p>
          ) : !options?.available ? (
            <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
              {options?.reason ||
                "Google Sheets import is not available for this workspace."}
            </div>
          ) : step === "connect" ? (
            <div className="space-y-4">
              {!status?.configured ? (
                <div className="rounded-xl border border-[#ffd9a8] bg-[#fff4e5] px-4 py-3 text-sm text-warning">
                  Ask your platform admin to add Google Client ID and Secret on
                  the Google Sheets connector first.
                </div>
              ) : (
                <p className="text-sm text-muted">
                  Connect a Google account that can open the spreadsheets you
                  want to import. We only request read-only access.
                </p>
              )}
              {status?.email ? (
                <p className="text-sm text-navy">
                  Last connected: <strong>{status.email}</strong>
                </p>
              ) : null}
            </div>
          ) : step === "sheet" ? (
            <div className="space-y-4">
              {status?.email ? (
                <p className="text-sm text-muted">
                  Connected as <strong className="text-navy">{status.email}</strong>
                </p>
              ) : null}
              <CustomSelect
                label="Spreadsheet"
                value={spreadsheetId}
                onChange={(value) => void onPickSpreadsheet(value)}
                options={[
                  { value: "", label: "Select a spreadsheet" },
                  ...spreadsheets.map((file) => ({
                    value: file.id,
                    label: file.name,
                  })),
                ]}
              />
              {spreadsheetId ? (
                <CustomSelect
                  label="Tab"
                  value={sheetTitle}
                  onChange={setSheetTitle}
                  options={[
                    { value: "", label: "Select a tab" },
                    ...tabs.map((tab) => ({
                      value: tab.title,
                      label: tab.title,
                    })),
                  ]}
                />
              ) : null}
            </div>
          ) : step === "type" ? (
            <div className="space-y-3">
              <p className="text-sm text-muted">
                Reading <strong className="text-navy">{fileName}</strong> (
                {rows.length.toLocaleString()} rows). Choose what to import.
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
          ) : step === "match" && target ? (
            <div className="space-y-4">
              <p className="text-sm text-muted">
                Match spreadsheet columns to WorkVale fields.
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
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4">
          {step === "connect" ? (
            <button
              type="button"
              disabled={busy || !status?.configured}
              onClick={() => void startGoogleConnect()}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              Connect Google
            </button>
          ) : null}
          {step === "sheet" ? (
            <>
              <button
                type="button"
                disabled={busy || !spreadsheetId || !sheetTitle}
                onClick={() => void loadSheetRows()}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                Continue
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onDisconnect()}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-danger hover:bg-[#fdecee] disabled:opacity-60"
              >
                Disconnect Google
              </button>
            </>
          ) : null}
          {step === "type" ? (
            <>
              <button
                type="button"
                disabled={busy || !targetId}
                onClick={() => void goToMatch()}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={() => setStep("sheet")}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
              >
                Back
              </button>
            </>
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
                onClick={() => setStep("type")}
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
          {step === "done" ? (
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
