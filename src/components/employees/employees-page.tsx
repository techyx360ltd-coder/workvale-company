"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import { ImportEmployeesModal } from "@/components/employees/import-employees-modal";
import {
  completeEmployeeOnboarding,
  listEmployees,
  requestEmployeeOnboardingCorrections,
  sendEmployeeOnboardingInvite,
  updateEmployee,
} from "@/lib/api";
import {
  deploymentStateOptions,
  employeeQuickTabs,
  employmentCategoryOptions,
  employmentStatusOptions,
  fullName,
  type DeploymentState,
  type EmployeeQuickTab,
  type EmployeeRecord,
  type EmploymentCategory,
  type EmploymentStatus,
} from "@/lib/demo-employees";
import { mapEmployee, toApiEmployeeStatus } from "@/lib/employee-map";
import { toast } from "@/lib/toast";

function StatusPill({ status }: { status: EmploymentStatus }) {
  const styles: Record<EmploymentStatus, string> = {
    Active: "bg-primary-soft text-primary",
    Inactive: "bg-surface text-muted",
    Terminated: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function CategoryPill({ category }: { category: EmploymentCategory }) {
  const styles: Record<EmploymentCategory, string> = {
    Internal: "bg-[#e8eef8] text-navy",
    Outsourced: "bg-[#eef2ff] text-[#2857FF]",
    Candidate: "bg-[#fff4e5] text-warning",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[category]}`}
    >
      {category}
    </span>
  );
}

export function EmployeesPage() {
  return (
    <Suspense fallback={null}>
      <EmployeesPageInner />
    </Suspense>
  );
}

function EmployeesPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const employeeParam = searchParams.get("employee");
  const { openSidebar } = useDashboardShell();
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [quickTab, setQuickTab] = useState<EmployeeQuickTab>("all");
  const [status, setStatus] = useState<EmploymentStatus | "all">("all");
  const [category, setCategory] = useState<EmploymentCategory | "all">("all");
  const [deployment, setDeployment] = useState<DeploymentState | "all">("all");
  const [clientCompany, setClientCompany] = useState("all");
  const [department, setDepartment] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [importOpen, setImportOpen] = useState(false);

  async function refresh() {
    const rows = await listEmployees();
    setEmployees(rows.map(mapEmployee));
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        await refresh();
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load employees",
            error instanceof Error ? error.message : "Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const clients = useMemo(
    () =>
      Array.from(
        new Set(
          employees
            .map((employee) => employee.clientCompany)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort(),
    [employees],
  );

  const departments = useMemo(
    () =>
      Array.from(new Set(employees.map((employee) => employee.department))).sort(),
    [employees],
  );

  const stats = useMemo(() => {
    const active = employees.filter(
      (employee) => employee.status === "Active",
    ).length;
    const internal = employees.filter(
      (employee) => employee.category === "Internal",
    ).length;
    const outsourced = employees.filter(
      (employee) => employee.category === "Outsourced",
    ).length;
    const deployed = employees.filter(
      (employee) => employee.deploymentState === "Deployed",
    ).length;
    return {
      total: employees.length,
      active,
      internal,
      outsourced,
      deployed,
    };
  }, [employees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((employee) => {
      if (quickTab === "active" && employee.status !== "Active") return false;
      if (quickTab === "inactive" && employee.status !== "Inactive") {
        return false;
      }
      if (quickTab === "undeployed" && employee.deploymentState !== "Undeployed") {
        return false;
      }
      if (status !== "all" && employee.status !== status) return false;
      if (category !== "all" && employee.category !== category) return false;
      if (deployment !== "all" && employee.deploymentState !== deployment) {
        return false;
      }
      if (clientCompany !== "all" && employee.clientCompany !== clientCompany) {
        return false;
      }
      if (department !== "all" && employee.department !== department) {
        return false;
      }
      if (!q) return true;
      return (
        fullName(employee).toLowerCase().includes(q) ||
        employee.employeeId.toLowerCase().includes(q) ||
        employee.email.toLowerCase().includes(q) ||
        employee.jobTitle.toLowerCase().includes(q) ||
        employee.department.toLowerCase().includes(q) ||
        (employee.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    employees,
    search,
    quickTab,
    status,
    category,
    deployment,
    clientCompany,
    department,
  ]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    quickTab !== "all" ||
    status !== "all" ||
    category !== "all" ||
    deployment !== "all" ||
    clientCompany !== "all" ||
    department !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [
    search,
    quickTab,
    status,
    category,
    deployment,
    clientCompany,
    department,
    pageSize,
  ]);

  function clearFilters() {
    setSearch("");
    setQuickTab("all");
    setStatus("all");
    setCategory("all");
    setDeployment("all");
    setClientCompany("all");
    setDepartment("all");
    setPage(1);
  }

  useEffect(() => {
    if (!employeeParam) return;
    const match = employees.find(
      (employee) =>
        employee.id === employeeParam ||
        employee.employeeId === employeeParam,
    );
    if (match) {
      setProfileId(match.id);
      setSearch(match.employeeId);
    }
  }, [employeeParam, employees]);

  const profile =
    employees.find((employee) => employee.id === profileId) ?? null;

  function openProfile(employee: EmployeeRecord) {
    setProfileId(employee.id);
  }

  function exportCsv() {
    const header = [
      "Employee ID",
      "Name",
      "Email",
      "Phone",
      "Type",
      "Job title",
      "Department",
      "Location",
      "Client",
      "Deployment",
      "Status",
      "Start date",
    ];
    const lines = filtered.map((row) =>
      [
        row.employeeId,
        fullName(row),
        row.email,
        row.phone,
        row.category,
        row.jobTitle,
        row.department,
        row.workLocation,
        row.clientCompany ?? "Not deployed",
        row.deploymentState,
        row.status,
        row.startDate,
      ]
        .map((value) =>
          value.includes(",") || value.includes('"')
            ? `"${value.replaceAll('"', '""')}"`
            : value,
        )
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "employees.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Export ready", "Your CSV download has started.");
  }

  async function toggleEmployeeStatus(employee: EmployeeRecord) {
    const nextStatus: EmploymentStatus =
      employee.status === "Active" ? "Inactive" : "Active";
    try {
      await updateEmployee(employee.id, {
        status: toApiEmployeeStatus(nextStatus),
      });
      toast.success(
        nextStatus === "Active"
          ? "Employee reactivated"
          : "Employee deactivated",
        fullName(employee),
      );
      await refresh();
      setProfileId((current) =>
        current === employee.id ? employee.id : current,
      );
    } catch (error) {
      toast.error(
        "Unable to update employee",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Employees"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Employees
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Manage your workforce, employment classification, and client
              deployments.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Export
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Import Employees
            </button>
            <button
              type="button"
              onClick={() => router.push("/employees/new")}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              + Add Employee
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Employees"
            value={stats.total}
            hint="All workforce records"
          />
          <StatCard
            label="Active Employees"
            value={stats.active}
            hint="Currently employed"
            hintTone="success"
          />
          <StatCard
            label="Internal"
            value={stats.internal}
            hint="Company staff"
          />
          <StatCard
            label="Deployed"
            value={stats.deployed}
            hint={`${stats.outsourced.toLocaleString()} outsourced total`}
            hintTone="success"
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-semibold text-navy">
              Employee directory
            </h2>
            <p className="mt-1 text-sm text-muted">
              Search, filter, and manage employees across internal and
              outsourced roles.
            </p>
          </div>

          <div className="space-y-4 border-b border-border px-5 py-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              <label className="relative min-w-0 flex-1">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, employee ID, email, job title or client"
                  className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm text-navy outline-none placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                />
              </label>

              <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
                {employeeQuickTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setQuickTab(tab.id)}
                    className={`rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                      quickTab === tab.id
                        ? "bg-navy text-white"
                        : "bg-surface text-muted hover:text-navy"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    Clear filters
                  </button>
                ) : null}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
              <CustomSelect
                label="Employment Status"
                value={status}
                onChange={(value) =>
                  setStatus(value as EmploymentStatus | "all")
                }
                options={[
                  { value: "all", label: "All statuses" },
                  ...employmentStatusOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Employment Type"
                value={category}
                onChange={(value) =>
                  setCategory(value as EmploymentCategory | "all")
                }
                options={[
                  { value: "all", label: "All types" },
                  ...employmentCategoryOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Deployment"
                value={deployment}
                onChange={(value) =>
                  setDeployment(value as DeploymentState | "all")
                }
                options={[
                  { value: "all", label: "All deployment states" },
                  ...deploymentStateOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Client Company"
                value={clientCompany}
                onChange={setClientCompany}
                options={[
                  { value: "all", label: "All clients" },
                  ...clients.map((item) => ({ value: item, label: item })),
                ]}
              />
              <CustomSelect
                label="Department"
                value={department}
                onChange={setDepartment}
                options={[
                  { value: "all", label: "All departments" },
                  ...departments.map((item) => ({ value: item, label: item })),
                ]}
              />
            </div>
          </div>

          {loading ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm text-muted">Loading employees…</p>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title={
                employees.length === 0
                  ? "No employees yet."
                  : "No employees match your filters."
              }
              description={
                employees.length === 0
                  ? "Import a roster or add employees to build your workforce directory."
                  : "Try adjusting your search or clearing some filters."
              }
              actionLabel={
                employees.length === 0 ? "Add Employee" : "Clear filters"
              }
              onAction={
                employees.length === 0
                  ? () => router.push("/employees/new")
                  : clearFilters
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-[1080px] w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Employee</th>
                      <th className="px-5 py-3 font-medium">Employee ID</th>
                      <th className="px-5 py-3 font-medium">Type</th>
                      <th className="px-5 py-3 font-medium">Job Title</th>
                      <th className="px-5 py-3 font-medium">Client Company</th>
                      <th className="px-5 py-3 font-medium">Department</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.map((employee) => (
                      <tr
                        key={employee.id}
                        className="border-t border-border align-top"
                      >
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => openProfile(employee)}
                            className="flex items-start gap-3 text-left"
                          >
                            <span
                              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                              style={{ backgroundColor: employee.accent }}
                            >
                              {employee.initials}
                            </span>
                            <span>
                              <span className="block font-semibold text-navy">
                                {fullName(employee)}
                              </span>
                              <span className="block text-xs text-muted">
                                {employee.email}
                              </span>
                              <span className="mt-1 block text-xs text-muted">
                                {employee.workLocation}
                              </span>
                            </span>
                          </button>
                        </td>
                        <td className="px-5 py-4 font-medium text-navy">
                          {employee.employeeId}
                        </td>
                        <td className="px-5 py-4">
                          <CategoryPill category={employee.category} />
                        </td>
                        <td className="px-5 py-4 text-navy">
                          {employee.jobTitle}
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {employee.clientCompany ?? (
                            <span className="text-muted/80">Not deployed</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {employee.department}
                        </td>
                        <td className="px-5 py-4">
                          <StatusPill status={employee.status} />
                        </td>
                        <td className="px-5 py-4">
                          <RowActionsMenu
                            aria-label={`Actions for ${fullName(employee)}`}
                            widthClassName="w-52"
                            items={[
                              {
                                label: "View Profile",
                                onClick: () => openProfile(employee),
                              },
                              {
                                label:
                                  employee.deploymentState === "Deployed"
                                    ? "View Deployment"
                                    : "Deploy Employee",
                                onClick: () =>
                                  router.push("/contracts-deployments"),
                              },
                              ...(employee.onboardingStatus ===
                                "pending_onboarding" ||
                              employee.onboardingStatus === "draft"
                                ? [
                                    {
                                      label: "Send Onboarding Invite",
                                      onClick: () =>
                                        void (async () => {
                                          try {
                                            const result =
                                              await sendEmployeeOnboardingInvite(
                                                employee.id,
                                              );
                                            toast.success(
                                              result.emailSent
                                                ? "Invite sent"
                                                : "Invite link ready",
                                              result.emailSent
                                                ? fullName(employee)
                                                : result.inviteUrl,
                                            );
                                            await refresh();
                                          } catch (error) {
                                            toast.error(
                                              "Invite failed",
                                              error instanceof Error
                                                ? error.message
                                                : "Please try again.",
                                            );
                                          }
                                        })(),
                                    },
                                  ]
                                : []),
                              ...(employee.onboardingStatus === "pending_review"
                                ? [
                                    {
                                      label: "Complete Onboarding",
                                      onClick: () =>
                                        void (async () => {
                                          try {
                                            await completeEmployeeOnboarding(
                                              employee.id,
                                            );
                                            toast.success(
                                              "Onboarding completed",
                                              fullName(employee),
                                            );
                                            await refresh();
                                          } catch (error) {
                                            toast.error(
                                              "Unable to complete",
                                              error instanceof Error
                                                ? error.message
                                                : "Please try again.",
                                            );
                                          }
                                        })(),
                                    },
                                    {
                                      label: "Request Corrections",
                                      onClick: () =>
                                        void (async () => {
                                          const message = window.prompt(
                                            "Describe what the employee should correct:",
                                          );
                                          if (!message?.trim()) return;
                                          try {
                                            await requestEmployeeOnboardingCorrections(
                                              employee.id,
                                              message.trim(),
                                            );
                                            toast.success(
                                              "Corrections requested",
                                              "A fresh onboarding invite was sent.",
                                            );
                                            await refresh();
                                          } catch (error) {
                                            toast.error(
                                              "Unable to request corrections",
                                              error instanceof Error
                                                ? error.message
                                                : "Please try again.",
                                            );
                                          }
                                        })(),
                                    },
                                  ]
                                : []),
                              {
                                label: "Edit Employee",
                                onClick: () =>
                                  toast.info(
                                    "Edit Employee",
                                    `${fullName(employee)} edit form will be wired next.`,
                                  ),
                              },
                              {
                                label:
                                  employee.status === "Active"
                                    ? "Deactivate Employee"
                                    : "Reactivate Employee",
                                tone: "warning",
                                separatorBefore: true,
                                onClick: () =>
                                  void toggleEmployeeStatus(employee),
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
                itemLabel="employees"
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

      <ImportEmployeesModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={refresh}
      />

      {profile ? (
        <EmployeeProfileModal
          employee={profile}
          onClose={() => setProfileId(null)}
          onViewDeployment={() => router.push("/contracts-deployments")}
        />
      ) : null}
    </>
  );
}

function EmployeeProfileModal({
  employee,
  onClose,
  onViewDeployment,
}: {
  employee: EmployeeRecord;
  onClose: () => void;
  onViewDeployment: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-navy/40 animate-fade-in"
        aria-label="Close"
        onClick={onClose}
      />
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-5">
          <div>
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">
              {employee.employeeId}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-navy">
              {fullName(employee)}
            </h3>
            <p className="mt-1 text-sm text-muted">{employee.jobTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy"
            aria-label="Close"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">
          <div className="flex flex-wrap gap-2">
            <StatusPill status={employee.status} />
            <CategoryPill category={employee.category} />
            {employee.onboardingStatus &&
            employee.onboardingStatus !== "completed" ? (
              <span className="inline-flex whitespace-nowrap rounded-full bg-[#e8f1ff] px-2.5 py-1 text-xs font-semibold text-[#2f6fed]">
                {employee.onboardingStatus.replaceAll("_", " ")}
              </span>
            ) : null}
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <ProfileTile label="Email" value={employee.email} />
            <ProfileTile label="Phone" value={employee.phone} />
            <ProfileTile label="Department" value={employee.department} />
            <ProfileTile label="Location" value={employee.workLocation} />
            <ProfileTile
              label="Client"
              value={employee.clientCompany ?? "Internal"}
            />
            <ProfileTile label="Deployment" value={employee.deploymentState} />
            <ProfileTile label="Start date" value={employee.startDate} />
            <ProfileTile label="Date added" value={employee.dateAdded} />
            <ProfileTile
              label="Onboarding"
              value={employee.onboardingStatus?.replaceAll("_", " ") ?? "completed"}
            />
          </dl>
          <button
            type="button"
            onClick={onViewDeployment}
            className="mt-6 w-full rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            View deployments
          </button>
        </div>
      </div>
    </div>
  );
}

function ProfileTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface/50 px-3 py-3">
      <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
        {label}
      </dt>
      <dd className="mt-1 break-all text-navy">{value}</dd>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  hintTone = "muted",
}: {
  label: string;
  value: number;
  hint: string;
  hintTone?: "muted" | "success" | "warning" | "danger";
}) {
  const hintClass = {
    muted: "text-muted",
    success: "text-primary",
    warning: "text-warning",
    danger: "text-danger",
  }[hintTone];

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {value.toLocaleString()}
      </p>
      <p className={`mt-2 text-xs font-medium ${hintClass}`}>{hint}</p>
    </article>
  );
}

function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="px-6 py-16 text-center">
      <h3 className="text-lg font-semibold text-navy">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        {actionLabel}
      </button>
    </div>
  );
}
