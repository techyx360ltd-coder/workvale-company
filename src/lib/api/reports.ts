import { apiFetch, readErrorMessage, sessionFetch } from "./client";
import type { ApiErrorBody } from "./client";

export type ApiCompanyReportType = "employees" | "clients" | "billing" | "payroll";

/** `null` means the viewer lacks the read permission for that area. */
export type ApiCompanyReportsSummary = {
  employees: number | null;
  clients: number | null;
  invoicesCount: number | null;
  billedTotal: number | null;
  collectedTotal: number | null;
  payrollPeriods: number | null;
  generatedAt: string;
};

export async function getCompanyReportsSummary() {
  return apiFetch<ApiCompanyReportsSummary>(
    "/reports/summary",
    { method: "GET" },
    "Unable to load company reports summary.",
  );
}

export async function downloadCompanyReport(
  report: ApiCompanyReportType,
  format: "csv" | "pdf",
) {
  const response = await sessionFetch(
    `/reports/export?report=${encodeURIComponent(report)}&format=${encodeURIComponent(format)}`,
    { method: "GET" },
  );
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to export report."));
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `workvale-${report}-${new Date().toISOString().slice(0, 10)}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
