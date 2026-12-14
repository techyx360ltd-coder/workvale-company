"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  FieldInput,
  FieldSelect,
  FieldTextarea,
} from "@/components/clients/form-fields";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  citiesForNigeriaState,
  locationCountryOptions,
  nigeriaStateOptions,
} from "@/lib/add-location-options";
import {
  listDepartments,
  listLocations,
  updateDepartment,
  updateLocation,
  type ApiDepartment,
  type ApiLocation,
} from "@/lib/api";
import {
  orgStructureScopeOptions,
  orgStructureStatusOptions,
  orgStructureTabs,
  type DepartmentRecord,
  type LocationRecord,
  type OrgStructureScope,
  type OrgStructureStatus,
  type OrgStructureTab,
} from "@/lib/demo-org-structure";
import { toast } from "@/lib/toast";

function formatAddedDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function mapDepartment(row: ApiDepartment): DepartmentRecord {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    scope: row.clientId ? "Client" : "Internal",
    clientId: row.clientId ?? null,
    clientCompany: row.clientName ?? null,
    employeeCount: row.employeeCount ?? 0,
    status: row.active ? "Active" : "Inactive",
    createdAt: formatAddedDate(row.createdAt),
  };
}

function mapLocation(row: ApiLocation): LocationRecord {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    scope: row.clientId ? "Client" : "Internal",
    clientId: row.clientId ?? null,
    clientCompany: row.clientName ?? null,
    city: row.city ?? "",
    state: row.state ?? "",
    country: row.country ?? "",
    address: row.address ?? "",
    employeeCount: row.employeeCount ?? 0,
    status: row.active ? "Active" : "Inactive",
    createdAt: formatAddedDate(row.createdAt),
  };
}

function StatusPill({ status }: { status: OrgStructureStatus }) {
  const styles: Record<OrgStructureStatus, string> = {
    Active: "bg-primary-soft text-primary",
    Inactive: "bg-surface text-muted",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function ScopePill({ scope }: { scope: OrgStructureScope }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        scope === "Internal"
          ? "bg-[#e8eef8] text-navy"
          : "bg-[#eef2ff] text-[#2857FF]"
      }`}
    >
      {scope}
    </span>
  );
}

export function DepartmentsLocationsPage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<OrgStructureTab>("departments");
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [locations, setLocations] = useState<LocationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<OrgStructureStatus | "all">("all");
  const [scope, setScope] = useState<OrgStructureScope | "all">("all");
  const [clientCompany, setClientCompany] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [editingDepartment, setEditingDepartment] =
    useState<DepartmentRecord | null>(null);
  const [editingLocation, setEditingLocation] = useState<LocationRecord | null>(
    null,
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [deptRows, locRows] = await Promise.all([
        listDepartments(),
        listLocations(),
      ]);
      setDepartments(deptRows.map(mapDepartment));
      setLocations(locRows.map(mapLocation));
    } catch (error) {
      setDepartments([]);
      setLocations([]);
      toast.error(
        "Unable to load structure",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const clients = useMemo(() => {
    const names = [
      ...departments.map((row) => row.clientCompany),
      ...locations.map((row) => row.clientCompany),
    ].filter((value): value is string => Boolean(value));
    return Array.from(new Set(names)).sort();
  }, [departments, locations]);

  const stats = useMemo(() => {
    const activeDepartments = departments.filter(
      (row) => row.status === "Active",
    ).length;
    const activeLocations = locations.filter(
      (row) => row.status === "Active",
    ).length;
    const clientDepartments = departments.filter(
      (row) => row.scope === "Client",
    ).length;
    const clientLocations = locations.filter(
      (row) => row.scope === "Client",
    ).length;
    return {
      departments: departments.length,
      activeDepartments,
      locations: locations.length,
      activeLocations,
      clientDepartments,
      clientLocations,
    };
  }, [departments, locations]);

  const filteredDepartments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return departments.filter((row) => {
      if (status !== "all" && row.status !== status) return false;
      if (scope !== "all" && row.scope !== scope) return false;
      if (clientCompany !== "all" && row.clientCompany !== clientCompany) {
        return false;
      }
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.code.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [departments, search, status, scope, clientCompany]);

  const filteredLocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return locations.filter((row) => {
      if (status !== "all" && row.status !== status) return false;
      if (scope !== "all" && row.scope !== scope) return false;
      if (clientCompany !== "all" && row.clientCompany !== clientCompany) {
        return false;
      }
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.code.toLowerCase().includes(q) ||
        row.city.toLowerCase().includes(q) ||
        row.state.toLowerCase().includes(q) ||
        row.address.toLowerCase().includes(q) ||
        (row.clientCompany?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [locations, search, status, scope, clientCompany]);

  const filtered =
    tab === "departments" ? filteredDepartments : filteredLocations;

  const hasActiveFilters =
    Boolean(search.trim()) ||
    status !== "all" ||
    scope !== "all" ||
    clientCompany !== "all";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedDepartments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDepartments.slice(start, start + pageSize);
  }, [filteredDepartments, currentPage, pageSize]);
  const pagedLocations = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredLocations.slice(start, start + pageSize);
  }, [filteredLocations, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, status, scope, clientCompany, pageSize, tab]);

  function clearFilters() {
    setSearch("");
    setStatus("all");
    setScope("all");
    setClientCompany("all");
    setPage(1);
  }

  async function toggleDepartmentStatus(row: DepartmentRecord) {
    const nextActive = row.status !== "Active";
    try {
      const updated = await updateDepartment(row.id, { active: nextActive });
      setDepartments((current) =>
        current.map((item) =>
          item.id === row.id ? mapDepartment(updated) : item,
        ),
      );
      toast.success(
        nextActive ? "Department reactivated" : "Department deactivated",
        row.name,
      );
    } catch (error) {
      toast.error(
        "Unable to update department",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  async function toggleLocationStatus(row: LocationRecord) {
    const nextActive = row.status !== "Active";
    try {
      const updated = await updateLocation(row.id, { active: nextActive });
      setLocations((current) =>
        current.map((item) =>
          item.id === row.id ? mapLocation(updated) : item,
        ),
      );
      toast.success(
        nextActive ? "Location reactivated" : "Location deactivated",
        row.name,
      );
    } catch (error) {
      toast.error(
        "Unable to update location",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Departments & Locations"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Departments & Locations
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Organise internal and client-side structure used for deployments
              and workforce assignment.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                if (tab === "locations") {
                  router.push("/locations/new");
                  return;
                }
                router.push("/departments/new");
              }}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              {tab === "departments" ? "+ Add Department" : "+ Add Location"}
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Departments"
            value={stats.departments}
            hint={`${stats.activeDepartments} active`}
            hintTone="success"
          />
          <StatCard
            label="Client Departments"
            value={stats.clientDepartments}
            hint="Tied to client companies"
          />
          <StatCard
            label="Locations"
            value={stats.locations}
            hint={`${stats.activeLocations} active`}
            hintTone="success"
          />
          <StatCard
            label="Client Locations"
            value={stats.clientLocations}
            hint="Sites and branches"
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
          <div className="border-b border-border px-5 py-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-navy">
                  Organisation structure
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Switch between departments and locations for your company and
                  clients.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {orgStructureTabs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                      tab === item.id
                        ? "bg-navy text-white"
                        : "bg-surface text-muted hover:text-navy"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 border-b border-border px-5 py-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              <label className="relative min-w-0 flex-1">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={
                    tab === "departments"
                      ? "Search by department name, code or client"
                      : "Search by location name, code, city or client"
                  }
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

            <div className="grid gap-3 md:grid-cols-3">
              <CustomSelect
                label="Status"
                value={status}
                onChange={(value) =>
                  setStatus(value as OrgStructureStatus | "all")
                }
                options={[
                  { value: "all", label: "All statuses" },
                  ...orgStructureStatusOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Scope"
                value={scope}
                onChange={(value) =>
                  setScope(value as OrgStructureScope | "all")
                }
                options={[
                  { value: "all", label: "All scopes" },
                  ...orgStructureScopeOptions.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
              <CustomSelect
                label="Client Company"
                value={clientCompany}
                onChange={setClientCompany}
                searchable={clients.length > 12}
                options={[
                  { value: "all", label: "All clients" },
                  ...clients.map((item) => ({ value: item, label: item })),
                ]}
              />
            </div>
          </div>

          {loading ? (
            <div className="px-6 py-16 text-center text-sm text-muted">
              Loading organisation structure…
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title={
                hasActiveFilters
                  ? tab === "departments"
                    ? "No departments match your filters."
                    : "No locations match your filters."
                  : tab === "departments"
                    ? "No departments yet."
                    : "No locations yet."
              }
              description={
                hasActiveFilters
                  ? "Try adjusting your search or clearing some filters."
                  : tab === "departments"
                    ? "Create your first department to organise deployments."
                    : "Create your first location to track sites and branches."
              }
              actionLabel={
                hasActiveFilters
                  ? "Clear filters"
                  : tab === "departments"
                    ? "Add Department"
                    : "Add Location"
              }
              onAction={() => {
                if (hasActiveFilters) {
                  clearFilters();
                  return;
                }
                router.push(
                  tab === "departments" ? "/departments/new" : "/locations/new",
                );
              }}
            />
          ) : tab === "departments" ? (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-[960px] w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Department</th>
                      <th className="px-5 py-3 font-medium">Code</th>
                      <th className="px-5 py-3 font-medium">Scope</th>
                      <th className="px-5 py-3 font-medium">Client Company</th>
                      <th className="px-5 py-3 font-medium">Employees</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedDepartments.map((row) => (
                      <tr
                        key={row.id}
                        className="border-t border-border align-top"
                      >
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => setEditingDepartment(row)}
                            className="text-left"
                          >
                            <span className="block font-semibold text-navy">
                              {row.name}
                            </span>
                            <span className="mt-1 block text-xs text-muted">
                              Added {row.createdAt}
                            </span>
                          </button>
                        </td>
                        <td className="px-5 py-4 font-medium text-navy">
                          {row.code}
                        </td>
                        <td className="px-5 py-4">
                          <ScopePill scope={row.scope} />
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {row.clientCompany ?? (
                            <span className="text-muted/80">Internal</span>
                          )}
                        </td>
                        <td className="px-5 py-4 font-medium text-navy">
                          {row.employeeCount.toLocaleString()}
                        </td>
                        <td className="px-5 py-4">
                          <StatusPill status={row.status} />
                        </td>
                        <td className="px-5 py-4">
                          <RowActionsMenu
                            aria-label={`Actions for ${row.name}`}
                            widthClassName="w-48"
                            items={[
                              {
                                label: "View Department",
                                onClick: () => setEditingDepartment(row),
                              },
                              {
                                label: "Edit Department",
                                onClick: () => setEditingDepartment(row),
                              },
                              {
                                label:
                                  row.status === "Active"
                                    ? "Deactivate"
                                    : "Reactivate",
                                tone: "warning",
                                separatorBefore: true,
                                onClick: () => void toggleDepartmentStatus(row),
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
                totalItems={filteredDepartments.length}
                itemLabel="departments"
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            </>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-[1080px] w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Location</th>
                      <th className="px-5 py-3 font-medium">Code</th>
                      <th className="px-5 py-3 font-medium">City / State</th>
                      <th className="px-5 py-3 font-medium">Scope</th>
                      <th className="px-5 py-3 font-medium">Client Company</th>
                      <th className="px-5 py-3 font-medium">Employees</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedLocations.map((row) => (
                      <tr
                        key={row.id}
                        className="border-t border-border align-top"
                      >
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => setEditingLocation(row)}
                            className="max-w-[280px] text-left whitespace-normal"
                          >
                            <span className="block font-semibold text-navy">
                              {row.name}
                            </span>
                            <span className="mt-1 block text-xs text-muted">
                              {row.address || "No address set"}
                            </span>
                          </button>
                        </td>
                        <td className="px-5 py-4 font-medium text-navy">
                          {row.code}
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {[row.city, row.state].filter(Boolean).join(", ") ||
                            "—"}
                        </td>
                        <td className="px-5 py-4">
                          <ScopePill scope={row.scope} />
                        </td>
                        <td className="px-5 py-4 text-muted">
                          {row.clientCompany ?? (
                            <span className="text-muted/80">Internal</span>
                          )}
                        </td>
                        <td className="px-5 py-4 font-medium text-navy">
                          {row.employeeCount.toLocaleString()}
                        </td>
                        <td className="px-5 py-4">
                          <StatusPill status={row.status} />
                        </td>
                        <td className="px-5 py-4">
                          <RowActionsMenu
                            aria-label={`Actions for ${row.name}`}
                            widthClassName="w-48"
                            items={[
                              {
                                label: "View Location",
                                onClick: () => setEditingLocation(row),
                              },
                              {
                                label: "Edit Location",
                                onClick: () => setEditingLocation(row),
                              },
                              {
                                label:
                                  row.status === "Active"
                                    ? "Deactivate"
                                    : "Reactivate",
                                tone: "warning",
                                separatorBefore: true,
                                onClick: () => void toggleLocationStatus(row),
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
                totalItems={filteredLocations.length}
                itemLabel="locations"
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

      {editingDepartment ? (
        <EditDepartmentModal
          department={editingDepartment}
          onClose={() => setEditingDepartment(null)}
          onSaved={(updated) => {
            setDepartments((current) =>
              current.map((item) =>
                item.id === updated.id ? mapDepartment(updated) : item,
              ),
            );
            setEditingDepartment(null);
          }}
        />
      ) : null}

      {editingLocation ? (
        <EditLocationModal
          location={editingLocation}
          onClose={() => setEditingLocation(null)}
          onSaved={(updated) => {
            setLocations((current) =>
              current.map((item) =>
                item.id === updated.id ? mapLocation(updated) : item,
              ),
            );
            setEditingLocation(null);
          }}
        />
      ) : null}
    </>
  );
}

function EditDepartmentModal({
  department,
  onClose,
  onSaved,
}: {
  department: DepartmentRecord;
  onClose: () => void;
  onSaved: (updated: ApiDepartment) => void;
}) {
  const [name, setName] = useState(department.name);
  const [code, setCode] = useState(department.code);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!name.trim()) {
      toast.error("Missing name", "Department name is required.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateDepartment(department.id, {
        name: name.trim(),
        code: code.trim() || undefined,
      });
      toast.success("Department updated", updated.name);
      onSaved(updated);
    } catch (error) {
      toast.error(
        "Unable to update",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <StructureModalShell
      title="Edit department"
      description={`${department.scope}${
        department.clientCompany ? ` · ${department.clientCompany}` : ""
      }`}
      onClose={onClose}
      primaryLabel={saving ? "Saving…" : "Save changes"}
      onPrimary={() => void save()}
      primaryDisabled={saving}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          id="edit-dept-name"
          label="Department name"
          required
          value={name}
          onChange={setName}
        />
        <FieldInput
          id="edit-dept-code"
          label="Code"
          value={code}
          onChange={setCode}
        />
      </div>
    </StructureModalShell>
  );
}

function EditLocationModal({
  location,
  onClose,
  onSaved,
}: {
  location: LocationRecord;
  onClose: () => void;
  onSaved: (updated: ApiLocation) => void;
}) {
  const [name, setName] = useState(location.name);
  const [code, setCode] = useState(location.code);
  const [country, setCountry] = useState(location.country || "Nigeria");
  const [state, setState] = useState(location.state);
  const [city, setCity] = useState(location.city);
  const [address, setAddress] = useState(location.address);
  const [saving, setSaving] = useState(false);

  const isNigeria = country === "Nigeria";
  const cityOptions = isNigeria ? citiesForNigeriaState(state) : [];

  async function save() {
    if (!name.trim()) {
      toast.error("Missing name", "Location name is required.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateLocation(location.id, {
        name: name.trim(),
        code: code.trim() || undefined,
        country: country.trim() || null,
        state: state.trim() || null,
        city: city.trim() || null,
        address: address.trim() || null,
      });
      toast.success("Location updated", updated.name);
      onSaved(updated);
    } catch (error) {
      toast.error(
        "Unable to update",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <StructureModalShell
      title="Edit location"
      description={`${location.scope}${
        location.clientCompany ? ` · ${location.clientCompany}` : ""
      }`}
      wide
      onClose={onClose}
      primaryLabel={saving ? "Saving…" : "Save changes"}
      onPrimary={() => void save()}
      primaryDisabled={saving}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          id="edit-loc-name"
          label="Location name"
          required
          value={name}
          onChange={setName}
        />
        <FieldInput
          id="edit-loc-code"
          label="Code"
          value={code}
          onChange={setCode}
        />
        <FieldSelect
          label="Country"
          value={country}
          onChange={(value) => {
            setCountry(value);
            setState("");
            setCity("");
          }}
          options={[...locationCountryOptions]}
          searchPlaceholder="Search countries…"
        />
        {isNigeria ? (
          <FieldSelect
            label="State"
            value={state}
            onChange={(value) => {
              setState(value);
              setCity("");
            }}
            options={[...nigeriaStateOptions]}
          />
        ) : (
          <FieldInput
            id="edit-loc-state"
            label="State / Region"
            value={state}
            onChange={setState}
          />
        )}
        {isNigeria && cityOptions.length > 0 ? (
          <FieldSelect
            label="City"
            value={city}
            onChange={setCity}
            options={cityOptions}
          />
        ) : (
          <FieldInput
            id="edit-loc-city"
            label="City"
            value={city}
            onChange={setCity}
          />
        )}
        <div className="sm:col-span-2">
          <FieldTextarea
            id="edit-loc-address"
            label="Address"
            value={address}
            onChange={setAddress}
          />
        </div>
      </div>
    </StructureModalShell>
  );
}

function StructureModalShell({
  title,
  description,
  children,
  onClose,
  onPrimary,
  primaryLabel,
  primaryDisabled,
  wide,
}: {
  title: string;
  description: string;
  children: ReactNode;
  onClose: () => void;
  onPrimary: () => void;
  primaryLabel: string;
  primaryDisabled?: boolean;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-4 sm:items-center">
      <div
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white shadow-xl ${
          wide ? "max-w-3xl" : "max-w-lg"
        }`}
      >
        <div className="border-b border-border px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-navy">{title}</h2>
              <p className="mt-1 text-sm text-muted">{description}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted transition hover:bg-surface hover:text-navy"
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
        </div>
        <div className="space-y-4 px-5 py-5 sm:px-6">{children}</div>
        <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4 sm:px-6">
          <button
            type="button"
            disabled={primaryDisabled}
            onClick={onPrimary}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Cancel
          </button>
        </div>
      </div>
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
