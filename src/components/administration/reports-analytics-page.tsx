"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  demoAttendanceTrend,
  demoClientMix,
  demoHeadcountTrend,
  demoReportKpis,
  demoReports,
  reportCategoryOptions,
  reportPeriodOptions,
  type ReportCategory,
  type ReportDefinition,
  type ReportFormat,
} from "@/lib/demo-reports-analytics";
import { toast } from "@/lib/toast";

function CategoryPill({ category }: { category: ReportCategory }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full bg-[#e8eef8] px-2.5 py-1 text-xs font-semibold text-navy">
      {category}
    </span>
  );
}

export function ReportsAnalyticsPage() {
  const { openSidebar } = useDashboardShell();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ReportCategory | "all">("all");
  const [period, setPeriod] = useState<(typeof reportPeriodOptions)[number]>(
    "Last 30 days",
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return demoReports.filter((report) => {
      if (category !== "all" && report.category !== category) return false;
      if (!q) return true;
      return (
        report.name.toLowerCase().includes(q) ||
        report.description.toLowerCase().includes(q) ||
        report.category.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  const hasActiveFilters = Boolean(search.trim()) || category !== "all";
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setPage(1);
  }

  function runReport(report: ReportDefinition, format: ReportFormat) {
    toast.success(
      "Report queued",
      `${report.name} will export as ${format} for ${period}.`,
    );
  }

  const clientMixTotal = demoClientMix.reduce(
    (sum, item) => sum + item.value,
    0,
  );

  return (
    <>
      <Topbar
        breadcrumb="Administration / Reports & Analytics"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Reports & Analytics
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Track workforce performance, attendance, contracts, and finance
              with ready-to-export operational reports.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="min-w-[180px]">
              <CustomSelect
                value={period}
                onChange={(value) =>
                  setPeriod(value as (typeof reportPeriodOptions)[number])
                }
                options={reportPeriodOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
            </div>
            <button
              type="button"
              onClick={() =>
                toast.info(
                  "Schedule report",
                  "Scheduled report delivery will be wired next.",
                )
              }
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Schedule report
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {demoReportKpis.map((kpi) => (
            <article
              key={kpi.label}
              className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]"
            >
              <p className="text-sm text-muted">{kpi.label}</p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
                {kpi.value}
              </p>
              <p
                className={`mt-2 text-xs font-medium ${
                  kpi.tone === "success"
                    ? "text-primary"
                    : kpi.tone === "warning"
                      ? "text-warning"
                      : "text-muted"
                }`}
              >
                {kpi.hint}
              </p>
            </article>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:col-span-2">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-navy">
                  Headcount & deployment trend
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Internal, outsourced, and deployed employees over six months.
                </p>
              </div>
              <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                {period}
              </span>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={demoHeadcountTrend}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="deployedFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e6e7ee" />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "#59697f", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#59697f", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: "#e6e7ee",
                      fontSize: 12,
                    }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="deployed"
                    name="Deployed"
                    stroke="var(--primary)"
                    fill="url(#deployedFill)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="outsourced"
                    name="Outsourced"
                    stroke="#051c3d"
                    fill="transparent"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="internal"
                    name="Internal"
                    stroke="#2857FF"
                    fill="transparent"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <h2 className="text-base font-semibold text-navy">
              Client industry mix
            </h2>
            <p className="mt-1 text-sm text-muted">
              Share of active clients by industry.
            </p>
            <div className="mt-4 flex flex-col items-center">
              <div className="relative h-[180px] w-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={demoClientMix}
                      dataKey="value"
                      innerRadius={58}
                      outerRadius={78}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {demoClientMix.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-xs text-muted">Clients</p>
                  <p className="text-2xl font-bold text-navy">
                    {clientMixTotal}
                  </p>
                </div>
              </div>
              <ul className="mt-4 w-full space-y-2">
                {demoClientMix.map((item) => (
                  <li
                    key={item.name}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-medium text-navy">{item.name}</span>
                    </span>
                    <span className="text-muted">{item.value}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        <section className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-navy">
              Attendance this week
            </h2>
            <p className="mt-1 text-sm text-muted">
              Present, late, and absent counts across deployed sites.
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={demoAttendanceTrend}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e6e7ee" />
                <XAxis
                  dataKey="day"
                  tick={{ fill: "#59697f", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#59697f", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: "#e6e7ee",
                    fontSize: 12,
                  }}
                />
                <Legend />
                <Bar
                  dataKey="present"
                  name="Present"
                  fill="var(--primary)"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="late"
                  name="Late"
                  fill="#ff9500"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="absent"
                  name="Absent"
                  fill="#59697f"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-semibold text-navy">Report catalogue</h2>
            <p className="mt-1 text-sm text-muted">
              Generate or schedule operational reports for your company modules.
            </p>
          </div>

          <div className="space-y-4 border-b border-border px-5 py-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              <label className="relative min-w-0 flex-1">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search reports by name, category or description"
                  className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-sm font-semibold text-primary hover:underline xl:shrink-0"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
            <div className="max-w-sm">
              <CustomSelect
                label="Category"
                value={category}
                onChange={(value) => {
                  setCategory(value as ReportCategory | "all");
                  setPage(1);
                }}
                options={[
                  { value: "all", label: "All categories" },
                  ...reportCategoryOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <h3 className="text-lg font-semibold text-navy">
                No reports match your filters.
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                Try another search or clear the category filter.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-[980px] w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Report</th>
                      <th className="px-5 py-3 font-medium">Category</th>
                      <th className="px-5 py-3 font-medium">Formats</th>
                      <th className="px-5 py-3 font-medium">Last generated</th>
                      <th className="px-5 py-3 font-medium">Schedule</th>
                      <th className="px-5 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.map((report) => (
                      <tr
                        key={report.id}
                        className="border-t border-border align-top"
                      >
                        <td className="px-5 py-4">
                          <p className="max-w-[280px] font-semibold text-navy whitespace-normal">
                            {report.name}
                          </p>
                          <p className="mt-1 max-w-[320px] text-xs text-muted whitespace-normal">
                            {report.description}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <CategoryPill category={report.category} />
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {report.formats.join(" · ")}
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {report.lastGenerated ?? "Never"}
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {report.schedule ?? "On demand"}
                        </td>
                        <td className="px-5 py-4">
                          <RowActionsMenu
                            aria-label={`Actions for ${report.name}`}
                            widthClassName="w-44"
                            items={[
                              {
                                label: "Export CSV",
                                onClick: () => runReport(report, "CSV"),
                              },
                              {
                                label: "Export PDF",
                                onClick: () => runReport(report, "PDF"),
                              },
                              {
                                label: "Export Excel",
                                onClick: () => runReport(report, "Excel"),
                              },
                              {
                                label: "Schedule",
                                separatorBefore: true,
                                onClick: () =>
                                  toast.info(
                                    "Schedule report",
                                    `${report.name} scheduling will be wired next.`,
                                  ),
                              },
                            ]}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <TablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={filtered.length}
                itemLabel="reports"
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            </>
          )}
        </section>
      </div>
    </>
  );
}
