"use client";

import { useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import { RowActionsMenu } from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  demoRoles,
  demoStaffAccess,
  permissionCatalog,
  permissionGroups,
  rolesPageTabs,
  type RoleKind,
  type RoleRecord,
  type RoleStatus,
  type RolesPageTab,
  type StaffAccessRecord,
} from "@/lib/demo-roles-permissions";
import { toast } from "@/lib/toast";

function RoleStatusPill({ status }: { status: RoleStatus }) {
  const styles: Record<RoleStatus, string> = {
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

function KindPill({ kind }: { kind: RoleKind }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        kind === "System"
          ? "bg-[#e8eef8] text-navy"
          : "bg-[#eef2ff] text-[#2857FF]"
      }`}
    >
      {kind}
    </span>
  );
}

function StaffStatusPill({
  status,
}: {
  status: StaffAccessRecord["status"];
}) {
  const styles: Record<StaffAccessRecord["status"], string> = {
    Active: "bg-primary-soft text-primary",
    Invited: "bg-[#fff4e5] text-warning",
    Suspended: "bg-[#fdecee] text-danger",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function RolesPermissionsPage() {
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<RolesPageTab>("roles");
  const [roles, setRoles] = useState(demoRoles);
  const [staff] = useState(demoStaffAccess);
  const [selectedRoleId, setSelectedRoleId] = useState(demoRoles[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<RoleKind | "all">("all");
  const [statusFilter, setStatusFilter] = useState<RoleStatus | "all">("all");
  const [staffRoleFilter, setStaffRoleFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const selectedRole = useMemo(
    () => roles.find((role) => role.id === selectedRoleId) ?? null,
    [roles, selectedRoleId],
  );

  const stats = useMemo(() => {
    const system = roles.filter((role) => role.kind === "System").length;
    const custom = roles.filter((role) => role.kind === "Custom").length;
    const active = roles.filter((role) => role.status === "Active").length;
    const assigned = roles.reduce((sum, role) => sum + role.memberCount, 0);
    return { total: roles.length, system, custom, active, assigned };
  }, [roles]);

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roles.filter((role) => {
      if (kindFilter !== "all" && role.kind !== kindFilter) return false;
      if (statusFilter !== "all" && role.status !== statusFilter) return false;
      if (!q) return true;
      return (
        role.name.toLowerCase().includes(q) ||
        role.description.toLowerCase().includes(q)
      );
    });
  }, [roles, search, kindFilter, statusFilter]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((member) => {
      if (staffRoleFilter !== "all" && member.roleId !== staffRoleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.roleName.toLowerCase().includes(q)
      );
    });
  }, [staff, search, staffRoleFilter]);

  const filtered = tab === "roles" ? filteredRoles : filteredStaff;
  const hasActiveFilters =
    Boolean(search.trim()) ||
    (tab === "roles" && (kindFilter !== "all" || statusFilter !== "all")) ||
    (tab === "staff" && staffRoleFilter !== "all");

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedRoles = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRoles.slice(start, start + pageSize);
  }, [filteredRoles, currentPage, pageSize]);
  const pagedStaff = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredStaff.slice(start, start + pageSize);
  }, [filteredStaff, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [search, kindFilter, statusFilter, staffRoleFilter, pageSize, tab]);

  function clearFilters() {
    setSearch("");
    setKindFilter("all");
    setStatusFilter("all");
    setStaffRoleFilter("all");
    setPage(1);
  }

  function updateSelectedRole(
    updater: (role: RoleRecord) => RoleRecord,
  ) {
    if (!selectedRole) return;
    setRoles((prev) =>
      prev.map((role) =>
        role.id === selectedRole.id ? updater(role) : role,
      ),
    );
  }

  function togglePermission(permissionId: string) {
    if (!selectedRole) return;
    if (selectedRole.kind === "System" && selectedRole.name === "Company Owner") {
      toast.info(
        "System role",
        "Company Owner keeps full access. Create a custom role to tailor permissions.",
      );
      return;
    }
    updateSelectedRole((role) => {
      const has = role.permissionIds.includes(permissionId);
      return {
        ...role,
        permissionIds: has
          ? role.permissionIds.filter((id) => id !== permissionId)
          : [...role.permissionIds, permissionId],
      };
    });
  }

  function toggleGroup(groupId: string, enable: boolean) {
    if (!selectedRole) return;
    if (selectedRole.kind === "System" && selectedRole.name === "Company Owner") {
      toast.info(
        "System role",
        "Company Owner keeps full access. Create a custom role to tailor permissions.",
      );
      return;
    }
    const groupPermissionIds = permissionCatalog
      .filter((item) => item.group === groupId)
      .map((item) => item.id);
    updateSelectedRole((role) => {
      const withoutGroup = role.permissionIds.filter(
        (id) => !groupPermissionIds.includes(id),
      );
      return {
        ...role,
        permissionIds: enable
          ? Array.from(new Set([...withoutGroup, ...groupPermissionIds]))
          : withoutGroup,
      };
    });
  }

  return (
    <>
      <Topbar
        breadcrumb="Administration / Roles & Permissions"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
              Roles & Permissions
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Manage staff access to your company workspace and control which
              modules and information they can access.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                toast.info(
                  "Invite Staff",
                  "Staff invite flow will be wired next.",
                )
              }
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Invite Staff
            </button>
            <button
              type="button"
              onClick={() =>
                toast.info(
                  "Create Custom Role",
                  "Custom role builder will be wired next.",
                )
              }
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              + Create Custom Role
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Roles" value={stats.total} hint="System and custom" />
          <StatCard
            label="System Roles"
            value={stats.system}
            hint="Seeded defaults"
          />
          <StatCard
            label="Custom Roles"
            value={stats.custom}
            hint="Created by your company"
          />
          <StatCard
            label="Staff Assigned"
            value={stats.assigned}
            hint={`${stats.active} active roles`}
            hintTone="success"
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
          <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="border-b border-border px-5 py-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-navy">
                    Access control
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Switch between role definitions and staff assignments.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {rolesPageTabs.map((item) => (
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
                      tab === "roles"
                        ? "Search by role name or description"
                        : "Search by staff name, email or role"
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

              {tab === "roles" ? (
                <div className="grid gap-3 md:grid-cols-2">
                  <CustomSelect
                    label="Role Type"
                    value={kindFilter}
                    onChange={(value) =>
                      setKindFilter(value as RoleKind | "all")
                    }
                    options={[
                      { value: "all", label: "All types" },
                      { value: "System", label: "System" },
                      { value: "Custom", label: "Custom" },
                    ]}
                  />
                  <CustomSelect
                    label="Status"
                    value={statusFilter}
                    onChange={(value) =>
                      setStatusFilter(value as RoleStatus | "all")
                    }
                    options={[
                      { value: "all", label: "All statuses" },
                      { value: "Active", label: "Active" },
                      { value: "Inactive", label: "Inactive" },
                    ]}
                  />
                </div>
              ) : (
                <CustomSelect
                  label="Assigned Role"
                  value={staffRoleFilter}
                  onChange={setStaffRoleFilter}
                  options={[
                    { value: "all", label: "All roles" },
                    ...roles.map((role) => ({
                      value: role.id,
                      label: role.name,
                    })),
                  ]}
                />
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <h3 className="text-lg font-semibold text-navy">
                  {tab === "roles"
                    ? "No roles match your filters."
                    : "No staff match your filters."}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                  Try adjusting your search or clearing some filters.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                  Clear filters
                </button>
              </div>
            ) : tab === "roles" ? (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-[780px] w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                      <tr>
                        <th className="px-5 py-3 font-medium">Role</th>
                        <th className="px-5 py-3 font-medium">Type</th>
                        <th className="px-5 py-3 font-medium">Members</th>
                        <th className="px-5 py-3 font-medium">Permissions</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedRoles.map((role) => {
                        const active = role.id === selectedRoleId;
                        return (
                          <tr
                            key={role.id}
                            className={`border-t border-border align-top ${
                              active ? "bg-primary-soft/40" : ""
                            }`}
                          >
                            <td className="px-5 py-4">
                              <button
                                type="button"
                                onClick={() => setSelectedRoleId(role.id)}
                                className="max-w-[240px] text-left whitespace-normal"
                              >
                                <span className="block font-semibold text-navy">
                                  {role.name}
                                </span>
                                <span className="mt-1 block text-xs text-muted">
                                  {role.description}
                                </span>
                              </button>
                            </td>
                            <td className="px-5 py-4">
                              <KindPill kind={role.kind} />
                            </td>
                            <td className="px-5 py-4 font-medium text-navy">
                              {role.memberCount}
                            </td>
                            <td className="px-5 py-4 text-muted">
                              {role.permissionIds.length}
                            </td>
                            <td className="px-5 py-4">
                              <RoleStatusPill status={role.status} />
                            </td>
                            <td className="px-5 py-4">
                              <RowActionsMenu
                                aria-label={`Actions for ${role.name}`}
                                widthClassName="w-48"
                                items={[
                                  {
                                    label: "Edit Permissions",
                                    onClick: () => setSelectedRoleId(role.id),
                                  },
                                  {
                                    label: "View Staff",
                                    onClick: () => {
                                      setTab("staff");
                                      setStaffRoleFilter(role.id);
                                      setSearch("");
                                    },
                                  },
                                  {
                                    label:
                                      role.status === "Active"
                                        ? "Deactivate"
                                        : "Activate",
                                    tone: "warning",
                                    separatorBefore: true,
                                    onClick: () => {
                                      if (role.kind === "System") {
                                        toast.info(
                                          "System role",
                                          "System roles stay available. Adjust membership instead.",
                                        );
                                        return;
                                      }
                                      setRoles((prev) =>
                                        prev.map((item) =>
                                          item.id === role.id
                                            ? {
                                                ...item,
                                                status:
                                                  item.status === "Active"
                                                    ? "Inactive"
                                                    : "Active",
                                              }
                                            : item,
                                        ),
                                      );
                                      toast.success(
                                        role.status === "Active"
                                          ? "Role deactivated"
                                          : "Role activated",
                                        role.name,
                                      );
                                    },
                                  },
                                ]}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  page={currentPage}
                  pageSize={pageSize}
                  totalItems={filteredRoles.length}
                  itemLabel="roles"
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
                  <table className="min-w-[820px] w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface text-xs tracking-wide text-muted uppercase">
                      <tr>
                        <th className="px-5 py-3 font-medium">Staff</th>
                        <th className="px-5 py-3 font-medium">Role</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium">Last Active</th>
                        <th className="px-5 py-3 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedStaff.map((member) => (
                        <tr
                          key={member.id}
                          className="border-t border-border align-top"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-start gap-3">
                              <span
                                className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                                style={{ backgroundColor: member.accent }}
                              >
                                {member.initials}
                              </span>
                              <span>
                                <span className="block font-semibold text-navy">
                                  {member.name}
                                </span>
                                <span className="block text-xs text-muted">
                                  {member.email}
                                </span>
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-navy">
                            {member.roleName}
                          </td>
                          <td className="px-5 py-4">
                            <StaffStatusPill status={member.status} />
                          </td>
                          <td className="px-5 py-4 text-muted">
                            {member.lastActive}
                          </td>
                          <td className="px-5 py-4">
                            <RowActionsMenu
                              aria-label={`Actions for ${member.name}`}
                              widthClassName="w-48"
                              items={[
                                {
                                  label: "Change Role",
                                  onClick: () =>
                                    toast.info(
                                      "Change Role",
                                      `${member.name} role reassignment will be wired next.`,
                                    ),
                                },
                                {
                                  label: "Resend Invite",
                                  onClick: () =>
                                    toast.info(
                                      "Resend Invite",
                                      member.status === "Invited"
                                        ? `Invite resent to ${member.email}.`
                                        : "Only invited staff can be resent an invite.",
                                    ),
                                },
                                {
                                  label:
                                    member.status === "Suspended"
                                      ? "Restore Access"
                                      : "Suspend Access",
                                  tone: "warning",
                                  separatorBefore: true,
                                  onClick: () =>
                                    toast.info(
                                      "Staff Access",
                                      `${member.name} access change will be wired next.`,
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
                  totalItems={filteredStaff.length}
                  itemLabel="staff"
                  onPageChange={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                  }}
                />
              </>
            )}
          </section>

          <section className="h-fit overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
            {selectedRole ? (
              <>
                <div className="border-b border-border px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                        Selected role
                      </p>
                      <h2 className="mt-1 text-lg font-semibold text-navy">
                        {selectedRole.name}
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        {selectedRole.description}
                      </p>
                    </div>
                    <RoleStatusPill status={selectedRole.status} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <KindPill kind={selectedRole.kind} />
                    <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                      {selectedRole.memberCount} members
                    </span>
                    <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                      Updated {selectedRole.updatedAt}
                    </span>
                  </div>
                  {selectedRole.kind === "System" ? (
                    <p className="mt-3 text-xs text-muted">
                      System roles are seeded defaults. Prefer a custom role when
                      you need a tailored permission set.
                    </p>
                  ) : null}
                </div>

                <div className="max-h-[70vh] space-y-5 overflow-y-auto px-5 py-5">
                  {permissionGroups.map((group) => {
                    const groupPermissions = permissionCatalog.filter(
                      (item) => item.group === group.id,
                    );
                    const enabledCount = groupPermissions.filter((item) =>
                      selectedRole.permissionIds.includes(item.id),
                    ).length;
                    const allEnabled = enabledCount === groupPermissions.length;

                    return (
                      <div key={group.id}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-navy">
                              {group.label}
                            </p>
                            <p className="text-xs text-muted">
                              {enabledCount} of {groupPermissions.length} enabled
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleGroup(group.id, !allEnabled)}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            {allEnabled ? "Clear group" : "Enable all"}
                          </button>
                        </div>
                        <div className="space-y-2">
                          {groupPermissions.map((permission) => {
                            const checked =
                              selectedRole.permissionIds.includes(
                                permission.id,
                              );
                            return (
                              <label
                                key={permission.id}
                                className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface/40 px-3 py-2.5"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    togglePermission(permission.id)
                                  }
                                  className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
                                />
                                <span className="min-w-0">
                                  <span className="block text-sm font-semibold text-navy">
                                    {permission.label}
                                  </span>
                                  <span className="mt-0.5 block text-xs text-muted">
                                    {permission.description}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4">
                  <button
                    type="button"
                    onClick={() =>
                      toast.success(
                        "Permissions saved",
                        `${selectedRole.name} permissions updated locally for now.`,
                      )
                    }
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
                  >
                    Save permissions
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab("staff");
                      setStaffRoleFilter(selectedRole.id);
                      setSearch("");
                    }}
                    className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                  >
                    Manage staff access
                  </button>
                </div>
              </>
            ) : (
              <div className="px-5 py-16 text-center">
                <h3 className="text-lg font-semibold text-navy">
                  No role selected
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                  Choose a role to review and edit its module permissions.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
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
