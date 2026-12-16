"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SearchIcon } from "@/components/dashboard/nav-icons";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  RowActionsMenu,
  type RowActionItem,
} from "@/components/ui/row-actions-menu";
import { TablePagination } from "@/components/ui/table-pagination";
import {
  createCompanyRole,
  deleteCompanyRole,
  getCompanyPermissionCatalog,
  inviteCompanyStaff,
  listCompanyRoles,
  listCompanyStaff,
  resendStaffInvite,
  updateCompanyRole,
  updateCompanyStaff,
  type ApiCompanyPermission,
  type ApiCompanyRole,
  type ApiCompanyStaff,
} from "@/lib/api";
import { accentForId } from "@/lib/performance-map";
import { toast } from "@/lib/toast";

type RolesPageTab = "roles" | "staff";
type ComposeState =
  | null
  | { kind: "create-role" }
  | { kind: "invite" }
  | { kind: "change-role"; member: ApiCompanyStaff };

const tabs: { id: RolesPageTab; label: string }[] = [
  { id: "roles", label: "Roles" },
  { id: "staff", label: "Staff Access" },
];

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatLastActive(member: ApiCompanyStaff) {
  if (member.status === "invited") return "Invite pending";
  if (!member.lastActive) return "Never signed in";
  const date = new Date(member.lastActive);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function fullName(member: ApiCompanyStaff) {
  return `${member.firstName} ${member.lastName}`.trim() || member.email;
}

function initialsOf(member: ApiCompanyStaff) {
  const parts = fullName(member).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "WV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function sameSet(a: Set<string>, b: Set<string>) {
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}

function RoleStatusPill({ status }: { status: ApiCompanyRole["status"] }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        status === "active"
          ? "bg-primary-soft text-primary"
          : "bg-surface text-muted"
      }`}
    >
      {status === "active" ? "Active" : "Inactive"}
    </span>
  );
}

function KindPill({ kind }: { kind: ApiCompanyRole["kind"] }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        kind === "system"
          ? "bg-[#e8eef8] text-navy"
          : "bg-[#eef2ff] text-[#2857FF]"
      }`}
    >
      {kind === "system" ? "System" : "Custom"}
    </span>
  );
}

function StaffStatusPill({ status }: { status: ApiCompanyStaff["status"] }) {
  const styles: Record<ApiCompanyStaff["status"], string> = {
    active: "bg-primary-soft text-primary",
    invited: "bg-[#fff4e5] text-warning",
    suspended: "bg-[#fdecee] text-danger",
  };
  const labels: Record<ApiCompanyStaff["status"], string> = {
    active: "Active",
    invited: "Invited",
    suspended: "Suspended",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export function RolesPermissionsPage() {
  return (
    <Suspense fallback={null}>
      <RolesPermissionsContent />
    </Suspense>
  );
}

function RolesPermissionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openSidebar } = useDashboardShell();
  const [tab, setTab] = useState<RolesPageTab>("roles");
  const [roles, setRoles] = useState<ApiCompanyRole[]>([]);
  const [staff, setStaff] = useState<ApiCompanyStaff[]>([]);
  const [permissions, setPermissions] = useState<ApiCompanyPermission[]>([]);
  const [groups, setGroups] = useState<{ id: string; label: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const [draft, setDraft] = useState<Set<string>>(new Set());
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [compose, setCompose] = useState<ComposeState>(null);
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | "system" | "custom">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [staffRoleFilter, setStaffRoleFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const handledParams = useRef(false);

  const refresh = useCallback(async () => {
    const [roleRes, staffRes] = await Promise.all([
      listCompanyRoles(),
      listCompanyStaff().catch(() => null),
    ]);
    setRoles(roleRes.items);
    if (staffRes) setStaff(staffRes.items);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [catalog] = await Promise.all([
          getCompanyPermissionCatalog(),
          refresh(),
        ]);
        if (cancelled) return;
        setPermissions(catalog.items);
        setGroups(catalog.groups);
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load roles",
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
  }, [refresh]);

  // Deep links from Settings: ?tab=staff, ?action=create-role | invite
  useEffect(() => {
    if (handledParams.current || loading) return;
    handledParams.current = true;
    const wantedTab = searchParams.get("tab");
    if (wantedTab === "staff" || wantedTab === "roles") setTab(wantedTab);
    const action = searchParams.get("action");
    if (action === "create-role") setCompose({ kind: "create-role" });
    if (action === "invite") {
      setTab("staff");
      setCompose({ kind: "invite" });
    }
    if (wantedTab || action) router.replace("/roles-permissions");
  }, [loading, searchParams, router]);

  // Drop the drawer selection if the role was removed from the catalogue.
  useEffect(() => {
    if (!selectedRoleId) return;
    if (!roles.some((role) => role.id === selectedRoleId)) {
      setSelectedRoleId(null);
      setDrawerClosing(false);
    }
  }, [roles, selectedRoleId]);

  const selectedRole = useMemo(
    () => roles.find((role) => role.id === selectedRoleId) ?? null,
    [roles, selectedRoleId],
  );

  useEffect(() => {
    setDraft(new Set(selectedRole?.permissionIds ?? []));
  }, [selectedRole]);

  function openRoleDrawer(id: string) {
    setDrawerClosing(false);
    setSelectedRoleId(id);
  }

  function closeRoleDrawer() {
    if (!selectedRoleId || drawerClosing) return;
    setDrawerClosing(true);
  }

  useEffect(() => {
    if (!selectedRoleId) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeRoleDrawer();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- closeRoleDrawer reads current selectedRoleId/drawerClosing
  }, [selectedRoleId, drawerClosing]);

  useEffect(() => {
    if (!drawerClosing) return;
    const timer = window.setTimeout(() => {
      setSelectedRoleId(null);
      setDrawerClosing(false);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [drawerClosing]);

  const editable = selectedRole?.kind === "custom";
  const dirty =
    selectedRole != null && !sameSet(draft, new Set(selectedRole.permissionIds));

  const stats = useMemo(
    () => ({
      total: roles.length,
      system: roles.filter((role) => role.kind === "system").length,
      custom: roles.filter((role) => role.kind === "custom").length,
      active: roles.filter((role) => role.status === "active").length,
      assigned: roles.reduce((sum, role) => sum + role.memberCount, 0),
    }),
    [roles],
  );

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
        fullName(member).toLowerCase().includes(q) ||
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

  function fail(title: string, error: unknown) {
    toast.error(title, error instanceof Error ? error.message : "Please try again.");
  }

  function togglePermission(permissionId: string) {
    if (!editable) {
      toast.info(
        "System role",
        "System roles keep their default access. Create a custom role to tailor permissions.",
      );
      return;
    }
    setDraft((prev) => {
      const next = new Set(prev);
      if (next.has(permissionId)) next.delete(permissionId);
      else next.add(permissionId);
      return next;
    });
  }

  function toggleGroup(groupId: string, enable: boolean) {
    if (!editable) {
      toast.info(
        "System role",
        "System roles keep their default access. Create a custom role to tailor permissions.",
      );
      return;
    }
    const ids = permissions.filter((item) => item.group === groupId).map((item) => item.id);
    setDraft((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (enable) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  async function savePermissions() {
    if (!selectedRole || !editable) return;
    if (draft.size === 0) {
      toast.error("No permissions", "Select at least one permission.");
      return;
    }
    setSavingPermissions(true);
    try {
      await updateCompanyRole(selectedRole.id, {
        permissionCodes: Array.from(draft),
      });
      toast.success("Permissions saved", `${selectedRole.name} was updated.`);
      await refresh();
    } catch (error) {
      fail("Unable to save permissions", error);
    } finally {
      setSavingPermissions(false);
    }
  }

  async function toggleRoleStatus(role: ApiCompanyRole) {
    try {
      await updateCompanyRole(role.id, {
        status: role.status === "active" ? "inactive" : "active",
      });
      toast.success(
        role.status === "active" ? "Role deactivated" : "Role activated",
        role.name,
      );
      await refresh();
    } catch (error) {
      fail("Unable to update role", error);
    }
  }

  async function removeRole(role: ApiCompanyRole) {
    if (!window.confirm(`Delete the role "${role.name}"? This cannot be undone.`)) {
      return;
    }
    try {
      await deleteCompanyRole(role.id);
      toast.success("Role deleted", role.name);
      await refresh();
    } catch (error) {
      fail("Unable to delete role", error);
    }
  }

  async function changeAccess(
    member: ApiCompanyStaff,
    status: "active" | "disabled",
  ) {
    try {
      await updateCompanyStaff(member.id, { status });
      toast.success(
        status === "disabled" ? "Access suspended" : "Access restored",
        fullName(member),
      );
      await refresh();
    } catch (error) {
      fail("Unable to update access", error);
    }
  }

  async function resendInvite(member: ApiCompanyStaff) {
    if (!member.pendingInviteId) {
      toast.info("Resend Invite", "Only invited staff can be sent an invite again.");
      return;
    }
    try {
      await resendStaffInvite(member.pendingInviteId);
      toast.success("Invite resent", `A new invite was sent to ${member.email}.`);
      await refresh();
    } catch (error) {
      fail("Unable to resend invite", error);
    }
  }

  function roleActions(role: ApiCompanyRole): RowActionItem[] {
    const items: RowActionItem[] = [
      {
        label: role.kind === "custom" ? "Edit Permissions" : "View Permissions",
        onClick: () => openRoleDrawer(role.id),
      },
      {
        label: "View Staff",
        onClick: () => {
          setTab("staff");
          setStaffRoleFilter(role.id);
          setSearch("");
        },
      },
    ];
    if (role.kind === "custom") {
      items.push(
        {
          label: role.status === "active" ? "Deactivate" : "Activate",
          tone: "warning",
          separatorBefore: true,
          onClick: () => void toggleRoleStatus(role),
        },
        {
          label: "Delete",
          tone: "danger",
          onClick: () => void removeRole(role),
        },
      );
    }
    return items;
  }

  function staffActions(member: ApiCompanyStaff): RowActionItem[] {
    if (member.isSelf) {
      return [
        {
          label: "This is you",
          onClick: () =>
            toast.info("Your access", "You cannot change your own role or access."),
        },
      ];
    }
    const items: RowActionItem[] = [
      {
        label: "Change Role",
        onClick: () => setCompose({ kind: "change-role", member }),
      },
    ];
    if (member.status === "invited") {
      items.push({ label: "Resend Invite", onClick: () => void resendInvite(member) });
    }
    if (member.status === "suspended") {
      items.push({
        label: "Restore Access",
        tone: "warning",
        separatorBefore: true,
        onClick: () => void changeAccess(member, "active"),
      });
    } else if (member.status === "active") {
      items.push({
        label: "Suspend Access",
        tone: "warning",
        separatorBefore: true,
        onClick: () => void changeAccess(member, "disabled"),
      });
    }
    return items;
  }

  const activeRoles = roles.filter((role) => role.status === "active");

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
              onClick={() => setCompose({ kind: "invite" })}
              className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              Invite Staff
            </button>
            <button
              type="button"
              onClick={() => setCompose({ kind: "create-role" })}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              + Create Custom Role
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Roles" value={stats.total} hint="System and custom" />
          <StatCard label="System Roles" value={stats.system} hint="Seeded defaults" />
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

        <div>
          <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
            <div className="border-b border-border px-5 py-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-navy">Access control</h2>
                  <p className="mt-1 text-sm text-muted">
                    Switch between role definitions and staff assignments.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {tabs.map((item) => (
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
                    onChange={(value) => setKindFilter(value as "all" | "system" | "custom")}
                    options={[
                      { value: "all", label: "All types" },
                      { value: "system", label: "System" },
                      { value: "custom", label: "Custom" },
                    ]}
                  />
                  <CustomSelect
                    label="Status"
                    value={statusFilter}
                    onChange={(value) =>
                      setStatusFilter(value as "all" | "active" | "inactive")
                    }
                    options={[
                      { value: "all", label: "All statuses" },
                      { value: "active", label: "Active" },
                      { value: "inactive", label: "Inactive" },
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
                    ...roles.map((role) => ({ value: role.id, label: role.name })),
                  ]}
                />
              )}
            </div>

            {loading ? (
              <div className="px-6 py-16 text-center text-sm text-muted">Loading…</div>
            ) : filtered.length === 0 ? (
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
                      {pagedRoles.map((role) => (
                        <tr
                          key={role.id}
                          className={`cursor-pointer border-t border-border align-top transition hover:bg-surface/70 ${
                            role.id === selectedRoleId && !drawerClosing
                              ? "bg-primary-soft/40"
                              : ""
                          }`}
                          onClick={() => openRoleDrawer(role.id)}
                        >
                          <td className="px-5 py-4">
                            <div className="max-w-[320px] text-left whitespace-normal">
                              <span className="block font-semibold text-navy">
                                {role.name}
                              </span>
                              <span className="mt-1 block text-xs text-muted">
                                {role.description}
                              </span>
                            </div>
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
                          <td
                            className="px-5 py-4"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <RowActionsMenu
                              aria-label={`Actions for ${role.name}`}
                              widthClassName="w-48"
                              items={roleActions(role)}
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
                        <tr key={member.id} className="border-t border-border align-top">
                          <td className="px-5 py-4">
                            <div className="flex items-start gap-3">
                              <span
                                className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                                style={{ backgroundColor: accentForId(member.id) }}
                              >
                                {initialsOf(member)}
                              </span>
                              <span>
                                <span className="block font-semibold text-navy">
                                  {fullName(member)}
                                  {member.isSelf ? (
                                    <span className="ml-2 text-xs font-medium text-muted">
                                      (you)
                                    </span>
                                  ) : null}
                                </span>
                                <span className="block text-xs text-muted">
                                  {member.email}
                                </span>
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-navy">{member.roleName}</td>
                          <td className="px-5 py-4">
                            <StaffStatusPill status={member.status} />
                          </td>
                          <td className="px-5 py-4 text-muted">
                            {formatLastActive(member)}
                          </td>
                          <td className="px-5 py-4">
                            <RowActionsMenu
                              aria-label={`Actions for ${fullName(member)}`}
                              widthClassName="w-48"
                              items={staffActions(member)}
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
        </div>
      </div>

      {selectedRole ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close role details"
            className={`absolute inset-0 bg-navy/40 ${
              drawerClosing
                ? "animate-drawer-backdrop-out"
                : "animate-drawer-backdrop-in"
            }`}
            onClick={closeRoleDrawer}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-drawer-title"
            className={`relative flex h-full w-full max-w-2xl flex-col bg-white shadow-[-12px_0_40px_rgba(5,28,61,0.12)] ${
              drawerClosing
                ? "animate-drawer-out-right"
                : "animate-drawer-in-right"
            }`}
          >
            <div className="border-b border-border px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                    Selected role
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <h2
                      id="role-drawer-title"
                      className="text-lg font-semibold text-navy"
                    >
                      {selectedRole.name}
                    </h2>
                    <RoleStatusPill status={selectedRole.status} />
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {selectedRole.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeRoleDrawer}
                  aria-label="Close"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted transition hover:bg-surface hover:text-navy"
                >
                  <svg
                    viewBox="0 0 20 20"
                    className="h-4 w-4"
                    fill="none"
                    aria-hidden
                  >
                    <path
                      d="M5 5l10 10M15 5 5 15"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <KindPill kind={selectedRole.kind} />
                <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                  {selectedRole.memberCount} members
                </span>
                <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                  Updated {formatDate(selectedRole.updatedAt)}
                </span>
              </div>
              {!editable ? (
                <p className="mt-3 text-xs text-muted">
                  System roles are seeded defaults and cannot be edited. Create a
                  custom role when you need a tailored permission set.
                </p>
              ) : null}
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {groups.map((group) => {
                const groupPermissions = permissions.filter(
                  (item) => item.group === group.id,
                );
                if (groupPermissions.length === 0) return null;
                const enabledCount = groupPermissions.filter((item) =>
                  draft.has(item.id),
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
                      {editable ? (
                        <button
                          type="button"
                          onClick={() => toggleGroup(group.id, !allEnabled)}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          {allEnabled ? "Clear group" : "Enable all"}
                        </button>
                      ) : null}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {groupPermissions.map((permission) => (
                        <label
                          key={permission.id}
                          className={`flex items-start gap-3 rounded-xl border border-border bg-surface/40 px-3 py-2.5 ${
                            editable
                              ? "cursor-pointer"
                              : "cursor-not-allowed opacity-80"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={draft.has(permission.id)}
                            disabled={!editable}
                            onChange={() => togglePermission(permission.id)}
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
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border px-5 py-4">
              {editable ? (
                <button
                  type="button"
                  disabled={!dirty || savingPermissions}
                  onClick={() => void savePermissions()}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                >
                  {savingPermissions ? "Saving…" : "Save permissions"}
                </button>
              ) : null}
              {editable && dirty ? (
                <button
                  type="button"
                  onClick={() =>
                    setDraft(new Set(selectedRole.permissionIds))
                  }
                  className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:text-navy"
                >
                  Discard changes
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  closeRoleDrawer();
                  setTab("staff");
                  setStaffRoleFilter(selectedRole.id);
                  setSearch("");
                }}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
              >
                Manage staff access
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {compose?.kind === "create-role" ? (
        <CreateRoleModal
          roles={roles}
          onClose={() => setCompose(null)}
          onCreated={async (role) => {
            setCompose(null);
            await refresh();
            setTab("roles");
            openRoleDrawer(role.id);
          }}
        />
      ) : null}
      {compose?.kind === "invite" ? (
        <InviteStaffModal
          roles={activeRoles}
          onClose={() => setCompose(null)}
          onInvited={async () => {
            setCompose(null);
            await refresh();
            setTab("staff");
          }}
        />
      ) : null}
      {compose?.kind === "change-role" ? (
        <ChangeRoleModal
          member={compose.member}
          roles={activeRoles}
          onClose={() => setCompose(null)}
          onSaved={async () => {
            setCompose(null);
            await refresh();
          }}
        />
      ) : null}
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
  hintTone?: "muted" | "success";
}) {
  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-navy">
        {value.toLocaleString()}
      </p>
      <p
        className={`mt-2 text-xs font-medium ${
          hintTone === "success" ? "text-primary" : "text-muted"
        }`}
      >
        {hint}
      </p>
    </article>
  );
}

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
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
            <h3 className="text-lg font-semibold text-navy">{title}</h3>
            <p className="mt-1 text-sm text-muted">{subtitle}</p>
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
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

function fieldClass() {
  return "mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
}

function CreateRoleModal({
  roles,
  onClose,
  onCreated,
}: {
  roles: ApiCompanyRole[];
  onClose: () => void;
  onCreated: (role: ApiCompanyRole) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [baseId, setBaseId] = useState(roles[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const base = roles.find((role) => role.id === baseId);

  async function submit() {
    if (!name.trim()) {
      toast.error("Missing name", "Give the role a name.");
      return;
    }
    if (!base || base.permissionIds.length === 0) {
      toast.error("Choose a starting point", "Pick a role to copy permissions from.");
      return;
    }
    setSaving(true);
    try {
      const created = await createCompanyRole({
        name: name.trim(),
        description: description.trim() || undefined,
        permissionCodes: base.permissionIds,
      });
      toast.success(
        "Role created",
        `${created.name} was created. Tick its permissions in the editor and save.`,
      );
      await onCreated(created);
    } catch (error) {
      toast.error(
        "Unable to create role",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="Create custom role"
      subtitle="Start from an existing role, then fine-tune its permissions."
      onClose={onClose}
    >
      <div className="space-y-3">
        <label className="block text-sm font-medium text-navy">
          Role name
          <input
            className={fieldClass()}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Site Lead"
          />
        </label>
        <label className="block text-sm font-medium text-navy">
          Description
          <input
            className={fieldClass()}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-navy">
          Start from
          <select
            className={fieldClass()}
            value={baseId}
            onChange={(event) => setBaseId(event.target.value)}
          >
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name} ({role.permissionIds.length} permissions)
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs font-normal text-muted">
            You can only copy permissions you hold yourself.
          </span>
        </label>
        <button
          type="button"
          disabled={saving}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          Create role
        </button>
      </div>
    </ModalShell>
  );
}

function InviteStaffModal({
  roles,
  onClose,
  onInvited,
}: {
  roles: ApiCompanyRole[];
  onClose: () => void;
  onInvited: () => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [roleCode, setRoleCode] = useState(roles[0]?.code ?? "");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!email.trim() || !roleCode) {
      toast.error("Missing fields", "Enter an email address and choose a role.");
      return;
    }
    setSaving(true);
    try {
      await inviteCompanyStaff({
        email: email.trim(),
        role: roleCode,
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
      });
      toast.success("Invite sent", `An invitation was sent to ${email.trim()}.`);
      await onInvited();
    } catch (error) {
      toast.error(
        "Unable to send invite",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="Invite staff"
      subtitle="They will receive a link to set their password and join your workspace."
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-navy">
            First name
            <input
              className={fieldClass()}
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-navy">
            Last name
            <input
              className={fieldClass()}
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
            />
          </label>
        </div>
        <label className="block text-sm font-medium text-navy">
          Email
          <input
            type="email"
            className={fieldClass()}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-navy">
          Role
          <select
            className={fieldClass()}
            value={roleCode}
            onChange={(event) => setRoleCode(event.target.value)}
          >
            {roles.map((role) => (
              <option key={role.id} value={role.code}>
                {role.name}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs font-normal text-muted">
            You can only invite people into roles with permissions you hold yourself.
          </span>
        </label>
        <button
          type="button"
          disabled={saving}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          Send invite
        </button>
      </div>
    </ModalShell>
  );
}

function ChangeRoleModal({
  member,
  roles,
  onClose,
  onSaved,
}: {
  member: ApiCompanyStaff;
  roles: ApiCompanyRole[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [roleId, setRoleId] = useState(member.roleId ?? roles[0]?.id ?? "");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!roleId || roleId === member.roleId) {
      onClose();
      return;
    }
    setSaving(true);
    try {
      await updateCompanyStaff(member.id, { roleId });
      toast.success("Role updated", `${fullName(member)}'s access was changed.`);
      await onSaved();
    } catch (error) {
      toast.error(
        "Unable to change role",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="Change role"
      subtitle={`${fullName(member)} · currently ${member.roleName}`}
      onClose={onClose}
    >
      <div className="space-y-3">
        <label className="block text-sm font-medium text-navy">
          New role
          <select
            className={fieldClass()}
            value={roleId}
            onChange={(event) => setRoleId(event.target.value)}
          >
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={saving}
          onClick={() => void submit()}
          className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          Save role
        </button>
      </div>
    </ModalShell>
  );
}
